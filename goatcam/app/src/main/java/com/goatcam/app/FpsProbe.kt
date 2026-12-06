package com.goatcam.app

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.ImageFormat
import android.hardware.camera2.CameraCaptureSession
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraDevice
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CaptureRequest
import android.hardware.camera2.CaptureResult
import android.hardware.camera2.TotalCaptureResult
import android.media.ImageReader
import android.os.Handler
import android.os.HandlerThread
import android.util.Range

/**
 * Teste real: abre a câmera em 1080p pedindo [fps,fps] (mesmo que o HyperOS não anuncie)
 * e mede quantos quadros o sensor entrega de verdade.
 */
object FpsProbe {
    data class Result(val measured: Float, val requested: Range<Int>, val applied: Range<Int>?, val error: String?)

    @Suppress("DEPRECATION")
    @SuppressLint("MissingPermission")
    fun run(ctx: Context, cameraId: String, fps: Int, done: (Result) -> Unit) {
        val cm = ctx.getSystemService(CameraManager::class.java)
        val chars = cm.getCameraCharacteristics(cameraId)
        val size = Camera2VideoEngine.videoSize(chars)
        val range = Camera2VideoEngine.fpsRange(chars, fps)
        val thread = HandlerThread("probe").apply { start() }
        val h = Handler(thread.looper)
        val reader = ImageReader.newInstance(size.width, size.height, ImageFormat.YUV_420_888, 4)
        reader.setOnImageAvailableListener({ r -> r.acquireLatestImage()?.close() }, h)
        var device: CameraDevice? = null
        var finished = false
        var first = 0L; var last = 0L; var frames = 0
        var applied: Range<Int>? = null

        fun finish(err: String?) {
            if (finished) return
            finished = true
            val m = if (frames > 1 && last > first) (frames - 1) * 1e9f / (last - first) else 0f
            runCatching { device?.close() }
            reader.close()
            thread.quitSafely()
            done(Result(m, range, applied, err))
        }

        try {
            cm.openCamera(cameraId, object : CameraDevice.StateCallback() {
                override fun onOpened(d: CameraDevice) {
                    device = d
                    d.createCaptureSession(listOf(reader.surface), object : CameraCaptureSession.StateCallback() {
                        override fun onConfigured(s: CameraCaptureSession) {
                            val req = d.createCaptureRequest(CameraDevice.TEMPLATE_RECORD).apply {
                                addTarget(reader.surface)
                                set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, range)
                                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO)
                            }.build()
                            val warmupUntil = System.nanoTime() + 1_000_000_000L
                            runCatching {
                                s.setRepeatingRequest(req, object : CameraCaptureSession.CaptureCallback() {
                                    override fun onCaptureCompleted(ss: CameraCaptureSession, r: CaptureRequest, res: TotalCaptureResult) {
                                        if (System.nanoTime() < warmupUntil) return
                                        val ts = res.get(CaptureResult.SENSOR_TIMESTAMP) ?: return
                                        applied = res.get(CaptureResult.CONTROL_AE_TARGET_FPS_RANGE)
                                        if (frames == 0) first = ts
                                        last = ts; frames++
                                    }
                                }, h)
                            }.onFailure { finish("Pedido recusado: ${it.message}"); return }
                            h.postDelayed({ finish(null) }, 3500)
                        }
                        override fun onConfigureFailed(s: CameraCaptureSession) = finish("Sessão 1080p recusada")
                    }, h)
                }
                override fun onDisconnected(d: CameraDevice) = finish("Câmera desconectada")
                override fun onError(d: CameraDevice, e: Int) = finish("Erro da câmera ($e)")
            }, h)
        } catch (e: Exception) {
            finish(e.message ?: "falha")
        }
    }
}
