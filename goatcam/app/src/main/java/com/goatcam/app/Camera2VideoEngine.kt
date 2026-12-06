package com.goatcam.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Matrix
import android.graphics.Rect
import android.graphics.SurfaceTexture
import android.hardware.camera2.CameraCaptureSession
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraDevice
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CaptureRequest
import android.hardware.camera2.CaptureResult
import android.hardware.camera2.TotalCaptureResult
import android.hardware.camera2.params.MeteringRectangle
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.util.Range
import android.util.Size
import android.view.Surface
import android.view.TextureView
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Motor Camera2: 1080p30/60 H.264 (16/20 Mbps). Usado para 60fps e como fallback se o CameraX falhar.
 * O MediaRecorder é preparado ANTES de o usuário apertar gravar, então o início é imediato.
 */
class Camera2VideoEngine(
    private val ctx: Context,
    private val textureView: TextureView,
    private val cameraId: String,
    private val fps: Int,
    private val listener: Listener,
) {
    interface Listener {
        fun onReady()
        fun onRecordingStarted()
        fun onRecordingSaved(uri: Uri?)
        fun onError(msg: String)
        /** FPS realmente entregue pelo sensor (medido pelos timestamps). */
        fun onFps(measured: Float) {}
    }

    companion object {
        /** Maior tamanho 16:9 até 1080p aceito pelo MediaRecorder. */
        fun videoSize(chars: CameraCharacteristics): Size {
            val sizes = chars.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)
                ?.getOutputSizes(MediaRecorder::class.java).orEmpty()
            return sizes.firstOrNull { it.width == 1920 && it.height == 1080 }
                ?: sizes.filter { it.width * 9 == it.height * 16 && it.height <= 1080 }.maxByOrNull { it.width }
                ?: Size(1280, 720)
        }

        /** Range exato [fps,fps]; senão o melhor com upper == fps; senão força [fps,fps]. */
        fun fpsRange(chars: CameraCharacteristics, fps: Int): Range<Int> =
            chars.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES).orEmpty().let { r ->
                r.firstOrNull { it.lower == fps && it.upper == fps } ?: r.filter { it.upper == fps }.maxByOrNull { it.lower }
            } ?: Range(fps, fps)
    }

    private val main = Handler(Looper.getMainLooper())
    private val cm = ctx.getSystemService(CameraManager::class.java)
    private val chars = cm.getCameraCharacteristics(cameraId)
    private val sensorOrientation = chars.get(CameraCharacteristics.SENSOR_ORIENTATION) ?: 90
    private val isFront = chars.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_FRONT
    private val size: Size = videoSize(chars)
    private val WIDTH = size.width
    private val HEIGHT = size.height
    private val BITRATE = if (fps >= 60) 20_000_000 else 16_000_000
    private val activeArray: Rect = chars.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE) ?: Rect(0, 0, WIDTH, HEIGHT)
    val maxZoom: Float = chars.get(CameraCharacteristics.SCALER_AVAILABLE_MAX_DIGITAL_ZOOM) ?: 1f
    private val fpsRange: Range<Int> = fpsRange(chars, fps)
    private val afRegionsSupported = (chars.get(CameraCharacteristics.CONTROL_MAX_REGIONS_AF) ?: 0) > 0

    private var thread: HandlerThread? = null
    private var bg: Handler? = null
    private var device: CameraDevice? = null
    private var session: CameraCaptureSession? = null
    private var previewSurface: Surface? = null
    private var recorder: MediaRecorder? = null
    private var pending: MediaOutput.PendingVideo? = null
    private var preparedHint = -1
    private var startWhenReady = false
    @Volatile private var closed = false
    @Volatile private var crop: Rect? = null
    @Volatile private var focusRect: MeteringRectangle? = null

    @Volatile var isRecording = false; private set
    @Volatile var deviceOrientation = 0
    var zoom = 1f; private set

    fun open() {
        thread = HandlerThread("cam2").also { it.start() }
        bg = Handler(thread!!.looper)
        if (textureView.isAvailable) {
            applyTransform(); openCamera()
        } else textureView.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
            override fun onSurfaceTextureAvailable(st: SurfaceTexture, w: Int, h: Int) { applyTransform(); openCamera() }
            override fun onSurfaceTextureSizeChanged(st: SurfaceTexture, w: Int, h: Int) = applyTransform()
            override fun onSurfaceTextureDestroyed(st: SurfaceTexture) = true
            override fun onSurfaceTextureUpdated(st: SurfaceTexture) {}
        }
    }

    // Preview em retrato: conteúdo 9:16, recortado ao centro (center-crop) na TextureView.
    private var sx = 1f
    private var sy = 1f
    private fun applyTransform() {
        val w = textureView.width.toFloat(); val h = textureView.height.toFloat()
        if (w == 0f || h == 0f) return
        val a = HEIGHT.toFloat() / WIDTH
        if (w / h > a) { sx = 1f; sy = (w / a) / h } else { sx = (h * a) / w; sy = 1f }
        textureView.setTransform(Matrix().apply { setScale(sx, sy, w / 2, h / 2) })
    }

    @SuppressLint("MissingPermission")
    private fun openCamera() {
        if (closed) return
        try {
            cm.openCamera(cameraId, object : CameraDevice.StateCallback() {
                override fun onOpened(d: CameraDevice) {
                    if (closed) { d.close(); return }
                    device = d; createSession()
                }
                override fun onDisconnected(d: CameraDevice) { d.close(); device = null }
                override fun onError(d: CameraDevice, error: Int) {
                    d.close(); device = null
                    post { listener.onError("Erro Camera2 ($error)") }
                }
            }, bg)
        } catch (e: Exception) {
            post { listener.onError("Falha ao abrir Camera2: ${e.message}") }
        }
    }

    private fun hint(): Int {
        val o = (deviceOrientation + 45) / 90 * 90 % 360
        return if (isFront) (sensorOrientation - o + 360) % 360 else (sensorOrientation + o) % 360
    }

    private fun prepareRecorder(): MediaRecorder {
        val out = MediaOutput.PendingVideo.create(ctx)
        pending = out
        val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(ctx) else @Suppress("DEPRECATION") MediaRecorder()
        val audio = ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        if (audio) r.setAudioSource(MediaRecorder.AudioSource.CAMCORDER)
        r.setVideoSource(MediaRecorder.VideoSource.SURFACE)
        r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        if (out.pfd != null) r.setOutputFile(out.pfd.fileDescriptor) else r.setOutputFile(out.file!!.absolutePath)
        r.setVideoEncoder(MediaRecorder.VideoEncoder.H264)
        r.setVideoEncodingBitRate(BITRATE)
        r.setVideoFrameRate(fps)
        r.setVideoSize(WIDTH, HEIGHT)
        if (audio) {
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioEncodingBitRate(192_000)
            r.setAudioSamplingRate(48_000)
            r.setAudioChannels(2)
        }
        preparedHint = hint()
        r.setOrientationHint(preparedHint)
        r.prepare()
        return r
    }

    @Suppress("DEPRECATION")
    private fun createSession() {
        val d = device ?: return
        try {
            session?.close(); session = null
            recorder?.release(); recorder = null
            pending?.discard(); pending = null
            val st = textureView.surfaceTexture ?: return
            st.setDefaultBufferSize(WIDTH, HEIGHT)
            if (previewSurface == null) previewSurface = Surface(st)
            meterStart = 0L
            val rec = prepareRecorder()
            recorder = rec
            d.createCaptureSession(listOf(previewSurface!!, rec.surface), object : CameraCaptureSession.StateCallback() {
                override fun onConfigured(s: CameraCaptureSession) {
                    if (closed) return
                    session = s
                    repeat(false)
                    post { listener.onReady() }
                    if (startWhenReady) { startWhenReady = false; beginRecording() }
                }
                override fun onConfigureFailed(s: CameraCaptureSession) {
                    post { listener.onError("Sessão 1080p60 não suportada") }
                }
            }, bg)
        } catch (e: Exception) {
            post { listener.onError("Falha ao preparar 60fps: ${e.message}") }
        }
    }

    private fun buildRequest(withRecorder: Boolean, afTrigger: Boolean = false): CaptureRequest? {
        val d = device ?: return null
        return d.createCaptureRequest(CameraDevice.TEMPLATE_RECORD).apply {
            addTarget(previewSurface!!)
            if (withRecorder) recorder?.surface?.let { addTarget(it) }
            set(CaptureRequest.CONTROL_MODE, CaptureRequest.CONTROL_MODE_AUTO)
            set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, fpsRange)
            crop?.let { set(CaptureRequest.SCALER_CROP_REGION, it) }
            val f = focusRect
            if (f != null && afRegionsSupported) {
                set(CaptureRequest.CONTROL_AF_REGIONS, arrayOf(f))
                set(CaptureRequest.CONTROL_AE_REGIONS, arrayOf(f))
                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_AUTO)
                if (afTrigger) set(CaptureRequest.CONTROL_AF_TRIGGER, CaptureRequest.CONTROL_AF_TRIGGER_START)
            } else {
                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO)
            }
        }.build()
    }

    private fun repeat(withRecorder: Boolean) {
        val s = session ?: return
        runCatching { buildRequest(withRecorder)?.let { s.setRepeatingRequest(it, fpsMeter, bg) } }
    }

    private var meterStart = 0L
    private var meterFrames = 0
    private var reported = 0
    private val fpsMeter = object : CameraCaptureSession.CaptureCallback() {
        override fun onCaptureCompleted(s: CameraCaptureSession, r: CaptureRequest, res: TotalCaptureResult) {
            val ts = res.get(CaptureResult.SENSOR_TIMESTAMP) ?: return
            if (meterStart == 0L) { meterStart = ts; meterFrames = 0; return }
            meterFrames++
            val dt = ts - meterStart
            if (dt >= 1_000_000_000L) {
                val f = meterFrames * 1e9f / dt
                meterStart = ts; meterFrames = 0
                if (reported++ < 1000) post { listener.onFps(f) }
            }
        }
    }

    fun startRecording() {
        bg?.post {
            if (isRecording || closed) return@post
            if (hint() != preparedHint) {
                // Aparelho girou desde a preparação: refaz com a orientação certa.
                startWhenReady = true
                createSession()
            } else beginRecording()
        }
    }

    private fun beginRecording() {
        val r = recorder ?: return
        try {
            r.start()
            isRecording = true
            repeat(true)
            post { listener.onRecordingStarted() }
        } catch (e: Exception) {
            post { listener.onError("Falha ao iniciar gravação: ${e.message}") }
        }
    }

    fun stopRecording() {
        bg?.post { stopInternal(reopen = true) }
    }

    private fun stopInternal(reopen: Boolean) {
        if (!isRecording) return
        isRecording = false
        runCatching { session?.stopRepeating() }
        val r = recorder
        recorder = null
        val out = pending
        pending = null
        val ok = runCatching { r?.stop() }.isSuccess
        r?.release()
        val uri = if (ok) out?.commit() else { out?.discard(); null }
        post { listener.onRecordingSaved(uri) }
        if (reopen && !closed) createSession()
    }

    fun setZoom(ratio: Float) {
        zoom = ratio.coerceIn(1f, maxZoom)
        val cw = (activeArray.width() / zoom).roundToInt()
        val chh = (activeArray.height() / zoom).roundToInt()
        val l = activeArray.left + (activeArray.width() - cw) / 2
        val t = activeArray.top + (activeArray.height() - chh) / 2
        crop = Rect(l, t, l + cw, t + chh)
        bg?.post { repeat(isRecording) }
    }

    /** x,y em pixels da TextureView. */
    fun focusAt(x: Float, y: Float) {
        val w = textureView.width.toFloat(); val h = textureView.height.toFloat()
        if (w == 0f || h == 0f) return
        // Desfaz o center-crop e leva para coordenadas normalizadas do conteúdo em retrato.
        val nx = (0.5f + (x / w - 0.5f) / sx).coerceIn(0f, 1f)
        val ny = (0.5f + (y / h - 0.5f) / sy).coerceIn(0f, 1f)
        // Retrato -> orientação do sensor.
        var (u, v) = when (sensorOrientation) {
            90 -> ny to 1f - nx
            270 -> 1f - ny to nx
            180 -> 1f - nx to 1f - ny
            else -> nx to ny
        }
        if (isFront) u = 1f - u
        val region = crop ?: activeArray
        val cx = region.left + u * region.width()
        val cy = region.top + v * region.height()
        val half = (min(region.width(), region.height()) * 0.08f)
        val r = Rect(
            max(region.left, (cx - half).toInt()), max(region.top, (cy - half).toInt()),
            min(region.right, (cx + half).toInt()), min(region.bottom, (cy + half).toInt())
        )
        focusRect = MeteringRectangle(r, MeteringRectangle.METERING_WEIGHT_MAX - 1)
        bg?.post {
            val s = session ?: return@post
            runCatching { buildRequest(isRecording, afTrigger = true)?.let { s.capture(it, null, bg) } }
            repeat(isRecording)
            bg?.removeCallbacksAndMessages("af")
            bg?.postAtTime({ focusRect = null; repeat(isRecording) }, "af", android.os.SystemClock.uptimeMillis() + 4000)
        }
    }

    fun close() {
        val b = bg ?: return
        b.post {
            stopInternal(reopen = false)
            closed = true
            runCatching { session?.close() }; session = null
            runCatching { device?.close() }; device = null
            recorder?.release(); recorder = null
            pending?.discard(); pending = null
            previewSurface?.release(); previewSurface = null
            thread?.quitSafely()
        }
        closed = true
        textureView.surfaceTextureListener = null
        bg = null
    }

    private fun post(r: () -> Unit) = main.post(r)
}
