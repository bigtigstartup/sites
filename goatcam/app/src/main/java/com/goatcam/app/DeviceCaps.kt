package com.goatcam.app

import android.content.Context
import android.content.SharedPreferences
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CameraMetadata
import android.media.CamcorderProfile
import android.media.MediaRecorder
import android.os.Build
import android.util.Size

/**
 * Detecção (feita uma vez, na primeira execução) do que o aparelho libera para apps de terceiros.
 * O resultado fica em SharedPreferences para não pesar na abertura do app.
 */
object DeviceCaps {
    private const val PREFS = "device_caps"
    private const val VERSION = 1
    private val FHD = Size(1920, 1080)

    fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    fun isDetected(ctx: Context) = prefs(ctx).getInt("version", 0) == VERSION

    /** facing = CameraMetadata.LENS_FACING_BACK/FRONT (mesmos valores do CameraSelector). */
    fun supports60(ctx: Context, facing: Int) =
        prefs(ctx).getBoolean("c2_60_$facing", false) || probed60(ctx, facing) >= 55f

    /** Resultado do teste real de 60fps (fps medido; -1 = não testado). */
    fun probed60(ctx: Context, facing: Int) =
        ctx.getSharedPreferences("probe", Context.MODE_PRIVATE).getFloat("p60_$facing", -1f)
    fun saveProbe60(ctx: Context, facing: Int, fps: Float) =
        ctx.getSharedPreferences("probe", Context.MODE_PRIVATE).edit().putFloat("p60_$facing", fps).apply()
    fun cameraId(ctx: Context, facing: Int): String? = prefs(ctx).getString("id_$facing", null)

    data class CamResult(val id: String, val facing: Int, val fhd60: Boolean, val report: String)

    fun facingName(f: Int?) = when (f) {
        CameraMetadata.LENS_FACING_BACK -> "TRASEIRA"
        CameraMetadata.LENS_FACING_FRONT -> "FRONTAL"
        CameraMetadata.LENS_FACING_EXTERNAL -> "EXTERNA"
        else -> "?"
    }

    private fun levelName(l: Int?) = when (l) {
        CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_LEGACY -> "LEGACY"
        CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_LIMITED -> "LIMITED"
        CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_FULL -> "FULL"
        CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_3 -> "LEVEL_3"
        CameraMetadata.INFO_SUPPORTED_HARDWARE_LEVEL_EXTERNAL -> "EXTERNAL"
        else -> "?($l)"
    }

    /** Consulta Camera2 + CamcorderProfile e grava o resultado. Rodar fora da main thread. */
    fun detectCamera2(ctx: Context): List<CamResult> {
        val cm = ctx.getSystemService(CameraManager::class.java)
        val results = mutableListOf<CamResult>()
        for (id in cm.cameraIdList) {
            val sb = StringBuilder()
            val ch = cm.getCameraCharacteristics(id)
            val facing = ch.get(CameraCharacteristics.LENS_FACING) ?: -1
            sb.append("== Câmera $id (${facingName(facing)}) ==\n")
            sb.append("Nível HW: ${levelName(ch.get(CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL))}\n")
            sb.append("Orientação do sensor: ${ch.get(CameraCharacteristics.SENSOR_ORIENTATION)}°\n")
            sb.append("Zoom digital máx: ${ch.get(CameraCharacteristics.SCALER_AVAILABLE_MAX_DIGITAL_ZOOM)}x\n")

            val ae = ch.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES).orEmpty()
            sb.append("AE FPS ranges: ${ae.joinToString { "[${it.lower},${it.upper}]" }}\n")

            val map = ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)
            var fhdMaxFps = 0.0
            var hasFhd = false
            if (map != null) {
                val recSizes = map.getOutputSizes(MediaRecorder::class.java).orEmpty()
                hasFhd = recSizes.any { it == FHD }
                val top = recSizes.sortedByDescending { it.width * it.height }.take(8)
                sb.append("Tamanhos p/ gravação: ${top.joinToString { "${it.width}x${it.height}" }}\n")
                for (s in top.filter { it.width >= 1280 }) {
                    val d = map.getOutputMinFrameDuration(MediaRecorder::class.java, s)
                    val fps = if (d > 0) 1e9 / d else 0.0
                    if (s == FHD) fhdMaxFps = fps
                    sb.append("  ${s.width}x${s.height}: até %.1f fps\n".format(fps))
                }
                val hs = map.highSpeedVideoSizes.orEmpty()
                if (hs.isNotEmpty()) {
                    sb.append("High-speed: ")
                    sb.append(hs.joinToString { s ->
                        "${s.width}x${s.height}" + map.getHighSpeedVideoFpsRangesFor(s)
                            .joinToString(prefix = "{", postfix = "}") { "${it.upper}" }
                    })
                    sb.append('\n')
                } else sb.append("High-speed: nenhum\n")
            }

            // CamcorderProfile
            id.toIntOrNull()?.let { nid ->
                val q = listOf(
                    "2160P" to CamcorderProfile.QUALITY_2160P,
                    "1080P" to CamcorderProfile.QUALITY_1080P,
                    "720P" to CamcorderProfile.QUALITY_720P,
                    "HS_1080P" to CamcorderProfile.QUALITY_HIGH_SPEED_1080P,
                    "HS_720P" to CamcorderProfile.QUALITY_HIGH_SPEED_720P,
                )
                sb.append("CamcorderProfile:\n")
                for ((n, qq) in q) {
                    val has = runCatching { CamcorderProfile.hasProfile(nid, qq) }.getOrDefault(false)
                    if (!has) { sb.append("  $n: não\n"); continue }
                    val p = profileInfo(nid, qq)
                    sb.append("  $n: sim $p\n")
                }
            }

            val ae60 = ae.any { it.upper >= 60 }
            val ae60fixed = ae.any { it.lower == 60 && it.upper == 60 }
            val fhd60 = hasFhd && ae60 && fhdMaxFps >= 59.0
            sb.append("→ 1080p60 via Camera2: ${if (fhd60) "SIM" else "NÃO"}")
            if (fhd60 && !ae60fixed) sb.append(" (sem range fixo [60,60])")
            sb.append("\n")
            results += CamResult(id, facing, fhd60, sb.toString())
        }

        val e = prefs(ctx).edit().clear()
        for (f in listOf(CameraMetadata.LENS_FACING_BACK, CameraMetadata.LENS_FACING_FRONT)) {
            // cameraIdList lista a câmera principal (lógica) de cada lado primeiro.
            val main = results.firstOrNull { it.facing == f } ?: continue
            e.putString("id_$f", main.id)
            e.putBoolean("c2_60_$f", main.fhd60)
        }
        e.putInt("version", VERSION).apply()
        return results
    }

    @Suppress("DEPRECATION")
    private fun profileInfo(id: Int, q: Int): String = runCatching {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val ep = CamcorderProfile.getAll(id.toString(), q)
            val v = ep?.videoProfiles?.firstOrNull() ?: return@runCatching ""
            "(${v.width}x${v.height} @${v.frameRate}fps, ${v.bitrate / 1_000_000}Mbps)"
        } else {
            val p = CamcorderProfile.get(id, q)
            "(${p.videoFrameWidth}x${p.videoFrameHeight} @${p.videoFrameRate}fps, ${p.videoBitRate / 1_000_000}Mbps)"
        }
    }.getOrDefault("")
}
