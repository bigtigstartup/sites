package com.goatcam.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Range
import android.view.MotionEvent
import android.view.OrientationEventListener
import android.view.ScaleGestureDetector
import android.view.Surface
import android.view.TextureView
import android.view.View
import android.view.WindowManager
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.FallbackStrategy
import androidx.camera.video.FileOutputOptions
import androidx.camera.video.MediaStoreOutputOptions
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {
    companion object { private var infoShown = false }

    private lateinit var previewView: PreviewView
    private lateinit var textureView: TextureView
    private lateinit var focusRing: View
    private lateinit var flash: View
    private lateinit var shutter: View
    private lateinit var timer: TextView
    private lateinit var btnFps: TextView
    private lateinit var btnSwitch: TextView
    private lateinit var modePhoto: TextView
    private lateinit var modeVideo: TextView
    private lateinit var zoomLabel: TextView

    private val main = Handler(Looper.getMainLooper())
    private var provider: ProcessCameraProvider? = null
    private var camera: Camera? = null
    private var imageCapture: ImageCapture? = null
    private var videoCapture: VideoCapture<Recorder>? = null
    private var recording: Recording? = null
    private var c2: Camera2VideoEngine? = null

    private var lensFacing = CameraSelector.LENS_FACING_BACK
    private var videoMode = false
    private var want60 = false
    private var resumed = false
    private var recStart = 0L
    private var rotation = Surface.ROTATION_0
    private var orientationDeg = 0

    private val permLauncher = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (!hasCam()) Toast.makeText(this, R.string.perm_needed, Toast.LENGTH_LONG).show()
        else if (resumed) startCamera()
    }

    private val orientationListener by lazy {
        object : OrientationEventListener(this) {
            override fun onOrientationChanged(o: Int) {
                if (o == ORIENTATION_UNKNOWN) return
                orientationDeg = o
                val r = when (o) {
                    in 45..134 -> Surface.ROTATION_270
                    in 135..224 -> Surface.ROTATION_180
                    in 225..314 -> Surface.ROTATION_90
                    else -> Surface.ROTATION_0
                }
                c2?.deviceOrientation = o
                if (r != rotation) {
                    rotation = r
                    imageCapture?.targetRotation = r
                    if (recording == null) videoCapture?.targetRotation = r
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setContentView(R.layout.activity_main)
        previewView = findViewById(R.id.previewView)
        textureView = findViewById(R.id.textureView)
        focusRing = findViewById(R.id.focusRing)
        flash = findViewById(R.id.flash)
        shutter = findViewById(R.id.shutter)
        timer = findViewById(R.id.timer)
        btnFps = findViewById(R.id.btnFps)
        btnSwitch = findViewById(R.id.btnSwitch)
        modePhoto = findViewById(R.id.modePhoto)
        modeVideo = findViewById(R.id.modeVideo)
        zoomLabel = findViewById(R.id.zoomLabel)
        previewView.implementationMode = PreviewView.ImplementationMode.PERFORMANCE
        previewView.scaleType = PreviewView.ScaleType.FILL_CENTER

        if (intent?.action == MediaStore.ACTION_VIDEO_CAPTURE || intent?.action == "android.media.action.VIDEO_CAMERA") videoMode = true

        ProcessCameraProvider.getInstance(this).also { f ->
            f.addListener({
                provider = f.get()
                if (resumed && hasCam() && (DeviceCaps.isDetected(this) || infoShown)) startCamera()
            }, ContextCompat.getMainExecutor(this))
        }

        shutter.setOnClickListener { onShutter() }
        btnSwitch.setOnClickListener { switchLens() }
        modePhoto.setOnClickListener { setMode(false) }
        modeVideo.setOnClickListener { setMode(true) }
        btnFps.setOnClickListener { toggleFps() }
        findViewById<View>(R.id.btnInfo).setOnClickListener {
            if (!isRecording()) startActivity(Intent(this, InfoActivity::class.java))
        }
        setupGestures()
        updateUi()
    }

    override fun onResume() {
        super.onResume()
        resumed = true
        if (!DeviceCaps.isDetected(this) && !infoShown) {
            infoShown = true
            // Primeira execução: detecta o que o aparelho libera e mostra a tela de info.
            startActivity(Intent(this, InfoActivity::class.java).putExtra(InfoActivity.EXTRA_FIRST_RUN, true))
            return
        }
        orientationListener.enable()
        if (!hasCam()) {
            permLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO) +
                if (android.os.Build.VERSION.SDK_INT <= 28) arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE) else emptyArray())
            return
        }
        if (want60 && !DeviceCaps.supports60(this, lensFacing)) want60 = false
        updateUi()
        startCamera()
    }

    override fun onPause() {
        resumed = false
        orientationListener.disable()
        stopRecording()
        releaseCamera()
        super.onPause()
    }

    private fun hasCam() = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
    private fun hasMic() = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
    private fun isRecording() = recording != null || c2?.isRecording == true
    private fun use60() = videoMode && want60 && DeviceCaps.supports60(this, lensFacing)

    private fun releaseCamera() {
        provider?.unbindAll()
        camera = null; imageCapture = null; videoCapture = null
        c2?.close(); c2 = null
    }

    // ---------------- Câmera ----------------

    private fun startCamera() {
        if (!resumed || !hasCam()) return
        if (use60()) startCamera2() else startCameraX()
    }

    private fun startCameraX() {
        val p = provider ?: return
        c2?.close(); c2 = null
        textureView.visibility = View.GONE
        previewView.visibility = View.VISIBLE

        val selector = CameraSelector.Builder().requireLensFacing(lensFacing).build()
        if (!runCatching { p.hasCamera(selector) }.getOrDefault(false)) return

        val preview = Preview.Builder().build().also { it.setSurfaceProvider(previewView.surfaceProvider) }
        camera?.cameraInfo?.zoomState?.removeObservers(this)
        p.unbindAll()
        imageCapture = null; videoCapture = null
        try {
            camera = if (videoMode) {
                val recorder = Recorder.Builder()
                    .setQualitySelector(QualitySelector.from(Quality.FHD, FallbackStrategy.lowerQualityOrHigherThan(Quality.FHD)))
                    .setTargetVideoEncodingBitRate(12_000_000)
                    .build()
                val vc = VideoCapture.Builder(recorder)
                    .setTargetFrameRate(Range(30, 30))
                    .setTargetRotation(rotation)
                    .build()
                videoCapture = vc
                p.bindToLifecycle(this, selector, preview, vc)
            } else {
                val ic = ImageCapture.Builder()
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                    .setTargetRotation(rotation)
                    .build()
                imageCapture = ic
                p.bindToLifecycle(this, selector, preview, ic)
            }
            camera?.cameraInfo?.zoomState?.observe(this) { zoomLabel.text = "%.1fx".format(it.zoomRatio) }
        } catch (e: Exception) {
            Toast.makeText(this, "Erro ao abrir câmera: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun startCamera2() {
        provider?.unbindAll()
        camera = null; imageCapture = null; videoCapture = null
        c2?.close()
        val id = DeviceCaps.cameraId(this, lensFacing) ?: run { want60 = false; updateUi(); startCameraX(); return }
        previewView.visibility = View.GONE
        textureView.visibility = View.VISIBLE
        zoomLabel.text = "1.0x"
        c2 = Camera2VideoEngine(this, textureView, id, object : Camera2VideoEngine.Listener {
            override fun onReady() {}
            override fun onRecordingStarted() { onRecStarted() }
            override fun onRecordingSaved(uri: Uri?) { onRecFinished(uri != null, null) }
            override fun onError(msg: String) {
                Toast.makeText(this@MainActivity, "$msg — usando 30fps", Toast.LENGTH_LONG).show()
                if (c2?.isRecording != true) {
                    want60 = false; updateUi(); startCameraX()
                }
            }
        }).also { it.deviceOrientation = orientationDeg; it.open() }
    }

    // ---------------- Ações ----------------

    private fun onShutter() {
        if (videoMode) {
            if (isRecording()) stopRecording() else startRecording()
        } else takePhoto()
    }

    private fun takePhoto() {
        val ic = imageCapture ?: return
        val name = MediaOutput.newName("IMG") + ".jpg"
        val legacy = if (MediaOutput.useMediaStore) null else MediaOutput.legacyFile(name)
        val opts = if (legacy == null) {
            ImageCapture.OutputFileOptions.Builder(
                contentResolver, MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                MediaOutput.values(name, "image/jpeg", pending = false)
            ).build()
        } else ImageCapture.OutputFileOptions.Builder(legacy).build()

        flash.animate().cancel()
        flash.alpha = 0.6f
        flash.animate().alpha(0f).setDuration(150).start()
        ic.takePicture(opts, ContextCompat.getMainExecutor(this), object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(r: ImageCapture.OutputFileResults) {
                legacy?.let { MediaOutput.scan(this@MainActivity, it, "image/jpeg") }
            }
            override fun onError(e: ImageCaptureException) {
                Toast.makeText(this@MainActivity, "Erro na foto: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        })
    }

    @SuppressLint("MissingPermission")
    private fun startRecording() {
        c2?.let { it.startRecording(); return }
        val vc = videoCapture ?: return
        val name = MediaOutput.newName("VID") + ".mp4"
        val legacy = if (MediaOutput.useMediaStore) null else MediaOutput.legacyFile(name)
        val pending = if (legacy == null) {
            vc.output.prepareRecording(
                this,
                MediaStoreOutputOptions.Builder(contentResolver, MediaStore.Video.Media.EXTERNAL_CONTENT_URI)
                    .setContentValues(MediaOutput.values(name, "video/mp4", pending = false)).build()
            )
        } else vc.output.prepareRecording(this, FileOutputOptions.Builder(legacy).build())
        if (hasMic()) pending.withAudioEnabled()
        recording = pending.start(ContextCompat.getMainExecutor(this)) { ev ->
            when (ev) {
                is VideoRecordEvent.Start -> onRecStarted()
                is VideoRecordEvent.Finalize -> {
                    recording = null
                    val ok = !ev.hasError() || ev.error == VideoRecordEvent.Finalize.ERROR_SOURCE_INACTIVE
                    if (ok) legacy?.let { MediaOutput.scan(this, it, "video/mp4") }
                    onRecFinished(ok, if (ok) null else "erro ${ev.error}")
                    videoCapture?.targetRotation = rotation
                }
            }
        }
        updateUi()
    }

    private fun stopRecording() {
        recording?.stop()
        c2?.takeIf { it.isRecording }?.stopRecording()
    }

    private fun onRecStarted() {
        recStart = SystemClock.elapsedRealtime()
        timer.visibility = View.VISIBLE
        main.post(tick)
        updateUi()
    }

    private fun onRecFinished(ok: Boolean, err: String?) {
        main.removeCallbacks(tick)
        timer.visibility = View.INVISIBLE
        if (!ok && err != null) Toast.makeText(this, "Vídeo não salvo: $err", Toast.LENGTH_SHORT).show()
        else if (ok) Toast.makeText(this, "Salvo em DCIM/GoatCam", Toast.LENGTH_SHORT).show()
        updateUi()
    }

    private val tick = object : Runnable {
        override fun run() {
            val s = (SystemClock.elapsedRealtime() - recStart) / 1000
            timer.text = "● %02d:%02d".format(TimeUnit.SECONDS.toMinutes(s), s % 60)
            main.postDelayed(this, 500)
        }
    }

    private fun setMode(video: Boolean) {
        if (isRecording() || video == videoMode) return
        videoMode = video
        updateUi()
        startCamera()
    }

    private fun toggleFps() {
        if (isRecording()) return
        if (!want60 && !DeviceCaps.supports60(this, lensFacing)) {
            Toast.makeText(this, R.string.no_60, Toast.LENGTH_LONG).show()
            return
        }
        want60 = !want60
        updateUi()
        startCamera()
    }

    private fun switchLens() {
        if (isRecording()) return
        lensFacing = if (lensFacing == CameraSelector.LENS_FACING_BACK) CameraSelector.LENS_FACING_FRONT else CameraSelector.LENS_FACING_BACK
        if (want60 && !DeviceCaps.supports60(this, lensFacing)) {
            want60 = false
            Toast.makeText(this, R.string.no_60, Toast.LENGTH_SHORT).show()
        }
        updateUi()
        startCamera()
    }

    private fun updateUi() {
        val rec = isRecording()
        modePhoto.setTextColor(if (!videoMode) 0xFFFFC107.toInt() else 0xFFFFFFFF.toInt())
        modeVideo.setTextColor(if (videoMode) 0xFFFFC107.toInt() else 0xFFFFFFFF.toInt())
        shutter.setBackgroundResource(
            when {
                !videoMode -> R.drawable.shutter_photo
                rec -> R.drawable.shutter_stop
                else -> R.drawable.shutter_video
            }
        )
        btnFps.visibility = if (videoMode && !rec) View.VISIBLE else View.INVISIBLE
        btnFps.text = if (want60) "60 FPS" else "30 FPS"
        val enabled = !rec
        btnSwitch.alpha = if (enabled) 1f else 0.3f
        modePhoto.alpha = if (enabled) 1f else 0.3f
        modeVideo.alpha = if (enabled) 1f else 0.3f
    }

    // ---------------- Gestos: toque p/ focar, pinça p/ zoom ----------------

    @SuppressLint("ClickableViewAccessibility")
    private fun setupGestures() {
        val scale = ScaleGestureDetector(this, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(d: ScaleGestureDetector): Boolean {
                c2?.let {
                    it.setZoom(it.zoom * d.scaleFactor)
                    zoomLabel.text = "%.1fx".format(it.zoom)
                    return true
                }
                val cam = camera ?: return true
                val z = cam.cameraInfo.zoomState.value ?: return true
                val r = (z.zoomRatio * d.scaleFactor).coerceIn(z.minZoomRatio, z.maxZoomRatio)
                cam.cameraControl.setZoomRatio(r)
                return true
            }
        })
        var downTime = 0L
        var moved = false
        var dx = 0f; var dy = 0f
        findViewById<View>(R.id.touchLayer).setOnTouchListener { _, e ->
            scale.onTouchEvent(e)
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { downTime = e.eventTime; moved = false; dx = e.x; dy = e.y }
                MotionEvent.ACTION_POINTER_DOWN -> moved = true
                MotionEvent.ACTION_MOVE -> if (Math.abs(e.x - dx) > 20 || Math.abs(e.y - dy) > 20) moved = true
                MotionEvent.ACTION_UP -> if (!moved && !scale.isInProgress && e.eventTime - downTime < 400) focusAt(e.x, e.y)
            }
            true
        }
    }

    private fun focusAt(x: Float, y: Float) {
        c2?.focusAt(x, y) ?: run {
            val cam = camera ?: return
            val point = previewView.meteringPointFactory.createPoint(x, y)
            val action = FocusMeteringAction.Builder(point, FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE)
                .setAutoCancelDuration(4, TimeUnit.SECONDS).build()
            cam.cameraControl.startFocusAndMetering(action)
        }
        focusRing.animate().cancel()
        focusRing.x = x - focusRing.width / 2f
        focusRing.y = y - focusRing.height / 2f
        focusRing.scaleX = 1.4f; focusRing.scaleY = 1.4f; focusRing.alpha = 1f
        focusRing.visibility = View.VISIBLE
        focusRing.animate().scaleX(1f).scaleY(1f).setDuration(200).withEndAction {
            focusRing.animate().alpha(0f).setStartDelay(800).setDuration(300).start()
        }.start()
    }
}
