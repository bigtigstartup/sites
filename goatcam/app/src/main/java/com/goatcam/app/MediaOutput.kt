package com.goatcam.app

import android.content.ContentValues
import android.content.Context
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.provider.MediaStore
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Saída em DCIM/GoatCam via MediaStore (API 29+) ou arquivo + MediaScanner (API 26-28). */
object MediaOutput {
    const val FOLDER = "GoatCam"
    val RELATIVE_PATH = "${Environment.DIRECTORY_DCIM}/$FOLDER"

    fun newName(prefix: String): String =
        prefix + "_" + SimpleDateFormat("yyyyMMdd_HHmmss_SSS", Locale.US).format(Date())

    val useMediaStore: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    fun legacyFile(name: String): File {
        @Suppress("DEPRECATION")
        val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), FOLDER)
        dir.mkdirs()
        return File(dir, name)
    }

    fun values(displayName: String, mime: String, pending: Boolean): ContentValues =
        ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                put(MediaStore.MediaColumns.RELATIVE_PATH, RELATIVE_PATH)
                if (pending) put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
        }

    fun scan(ctx: Context, file: File, mime: String) {
        MediaScannerConnection.scanFile(ctx.applicationContext, arrayOf(file.absolutePath), arrayOf(mime), null)
    }

    /** Arquivo de vídeo pré-criado para o MediaRecorder do motor Camera2. */
    class PendingVideo private constructor(
        private val ctx: Context,
        val uri: Uri?,
        val file: File?,
        val pfd: ParcelFileDescriptor?,
    ) {
        fun commit(): Uri? {
            pfd?.close()
            return if (uri != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val cv = ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }
                    ctx.contentResolver.update(uri, cv, null, null)
                }
                uri
            } else {
                file?.let { scan(ctx, it, "video/mp4") }
                file?.let { Uri.fromFile(it) }
            }
        }

        fun discard() {
            runCatching { pfd?.close() }
            uri?.let { u -> runCatching { ctx.contentResolver.delete(u, null, null) } }
            file?.delete()
        }

        companion object {
            fun create(ctx: Context): PendingVideo {
                val name = newName("VID")
                return if (useMediaStore) {
                    val uri = ctx.contentResolver.insert(
                        MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                        values("$name.mp4", "video/mp4", pending = true)
                    ) ?: error("MediaStore insert falhou")
                    val pfd = ctx.contentResolver.openFileDescriptor(uri, "rw")
                        ?: error("Não abriu o arquivo de vídeo")
                    PendingVideo(ctx, uri, null, pfd)
                } else {
                    PendingVideo(ctx, null, legacyFile("$name.mp4"), null)
                }
            }
        }
    }
}
