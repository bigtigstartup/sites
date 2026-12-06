package com.goatcam.app

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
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
        probeBtn = findViewById(R.id.btnProbe)
        probeBtn.setOnClickListener { startProbe() }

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
                append("Vídeo: maior qualidade disponível (1080p neste aparelho), H.264 ~16-20 Mbps\n")
                append(if (back60) "✅ 1080p60 traseira: disponível (Camera2, H.264 ~20 Mbps)\n"
                       else "⚠️ 1080p60 traseira: não anunciado para apps de terceiros. Toque em \"Testar 60fps real\" para forçar e medir.\n")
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

    private lateinit var probeBtn: Button

    private fun startProbe() {
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.CAMERA), 7); return
        }
        val summary = findViewById<TextView>(R.id.summary)
        probeBtn.isEnabled = false
        probeBtn.text = "Testando 60fps…"
        val queue = listOf(CameraMetadata.LENS_FACING_BACK, CameraMetadata.LENS_FACING_FRONT)
            .mapNotNull { f -> DeviceCaps.cameraId(this, f)?.let { f to it } }
        val out = StringBuilder()
        fun next(i: Int) {
            if (i >= queue.size) {
                runOnUiThread {
                    probeBtn.isEnabled = true
                    probeBtn.text = "Testar 60fps real"
                    summary.text = out.toString().trim()
                }
                return
            }
            val (facing, id) = queue[i]
            FpsProbe.run(this, id, 60) { r ->
                DeviceCaps.saveProbe60(this, facing, r.measured)
                out.append(DeviceCaps.facingName(facing)).append(": ")
                if (r.error != null) out.append("erro — ${r.error}\n")
                else {
                    out.append("%.1f fps reais".format(r.measured))
                    out.append(" (pedido [${r.requested.lower},${r.requested.upper}], aplicado ${r.applied?.let { "[${it.lower},${it.upper}]" } ?: "?"})")
                    out.append(if (r.measured >= 55f) " ✅ 60fps liberado\n" else " ⚠️ o sistema limita a ~30fps\n")
                }
                next(i + 1)
            }
        }
        next(0)
    }

    override fun onRequestPermissionsResult(rc: Int, p: Array<out String>, g: IntArray) {
        if (rc == 7 && g.firstOrNull() == PackageManager.PERMISSION_GRANTED) startProbe()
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
