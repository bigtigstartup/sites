package com.goatcam.app

import android.app.Activity
import android.hardware.camera2.CameraMetadata
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import androidx.camera.core.CameraInfo
import androidx.camera.core.DynamicRange
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.Recorder
import androidx.core.content.ContextCompat
import java.util.concurrent.Executors

/** Tela "Info do dispositivo": resoluções/fps que o aparelho libera para apps de terceiros. */
class InfoActivity : Activity() {
    companion object { const val EXTRA_FIRST_RUN = "first_run" }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_info)
        val summary = findViewById<TextView>(R.id.summary)
        val details = findViewById<TextView>(R.id.details)
        findViewById<Button>(R.id.btnClose).setOnClickListener { finish() }

        val exec = Executors.newSingleThreadExecutor()
        exec.execute {
            val cams = runCatching { DeviceCaps.detectCamera2(this) }.getOrElse { e ->
                runOnUiThread { summary.text = "Falha na detecção: ${e.message}" }
                return@execute
            }
            val header = "${Build.MANUFACTURER} ${Build.MODEL} • Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})\n\n"
            val c2text = cams.joinToString("\n") { it.report }
            val back60 = DeviceCaps.supports60(this, CameraMetadata.LENS_FACING_BACK)
            val front60 = DeviceCaps.supports60(this, CameraMetadata.LENS_FACING_FRONT)
            val sum = buildString {
                append("1080p30: disponível (CameraX, H.264 ~12 Mbps)\n")
                append(if (back60) "✅ 1080p60 traseira: disponível (Camera2, H.264 ~20 Mbps)\n"
                       else "⚠️ 1080p60 traseira: NÃO liberado para apps de terceiros — será usado 30fps\n")
                append(if (front60) "✅ 1080p60 frontal: disponível" else "⚠️ 1080p60 frontal: não disponível (30fps)")
            }
            runOnUiThread {
                summary.text = sum
                details.text = header + c2text
            }
            exec.shutdown()
            // Complemento: o que o Recorder do CameraX reporta.
            val f = ProcessCameraProvider.getInstance(this)
            f.addListener({
                val extra = runCatching { cameraXReport(f.get()) }.getOrElse { "CameraX: erro ${it.message}" }
                details.text = header + c2text + "\n" + extra
            }, ContextCompat.getMainExecutor(this))
        }
    }

    private fun cameraXReport(p: ProcessCameraProvider): String = buildString {
        append("== CameraX Recorder ==\n")
        for (info: CameraInfo in p.availableCameraInfos) {
            append("Lente ${DeviceCaps.facingName(info.lensFacing)}:\n")
            val q = Recorder.getVideoCapabilities(info).getSupportedQualities(DynamicRange.SDR)
            append("  Qualidades: ${q.joinToString { it.toString().substringAfter("name=").substringBefore(',').ifEmpty { it.toString() } }}\n")
            append("  FPS ranges: ${info.supportedFrameRateRanges.joinToString { "[${it.lower},${it.upper}]" }}\n")
        }
    }
}
