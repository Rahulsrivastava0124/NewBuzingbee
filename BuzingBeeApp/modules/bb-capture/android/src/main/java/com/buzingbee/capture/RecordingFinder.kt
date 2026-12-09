package com.buzingbee.capture

import android.content.Context
import android.net.Uri
import android.provider.MediaStore

/** A recording file found on disk that matches a call. */
data class RecordingFile(
    val uri: Uri,
    val sizeBytes: Long,
    val mimeType: String,
    val modifiedMs: Long,
)

/**
 * Finds the audio file the phone's own call recorder wrote for a call. Android
 * doesn't let an app record calls itself, so "Auto call recording" must be on in
 * the phone's Phone app; we pick the file up from MediaStore and upload it.
 *
 * Only files in a call-recorder folder (or named like one) count, so voice notes
 * and music are never uploaded. Known folders: Samsung "Recordings/Call",
 * OnePlus/Oppo/Realme "Recordings/Call Recordings", older OnePlus "Record/PhoneRecord",
 * Xiaomi "MIUI/sound_recorder/call_rec", Vivo "Record/Call".
 */
object RecordingFinder {

    // Lower-case substrings of the recorder's folder or file name.
    private val RECORDER_HINTS = listOf("call", "phonerecord")

    // The recorder saves the file as the call ends: match from just before the
    // call starts to a few minutes after it ends.
    private const val BEFORE_MS = 60 * 1000L
    private const val AFTER_END_MS = 5 * 60 * 1000L
    private const val RECENT_MS = 30L * 24 * 60 * 60 * 1000

    private val PROJECTION = arrayOf(
        MediaStore.Audio.Media._ID,
        MediaStore.Audio.Media.SIZE,
        MediaStore.Audio.Media.MIME_TYPE,
        MediaStore.Audio.Media.DATE_MODIFIED, // seconds
        MediaStore.Audio.Media.RELATIVE_PATH,
        MediaStore.Audio.Media.DISPLAY_NAME,
    )

    private fun isRecorderFile(relPath: String, name: String): Boolean {
        val where = "$relPath/$name".lowercase()
        return RECORDER_HINTS.any { where.contains(it) }
    }

    /** Reported in the health heartbeat: true once the phone's call recorder has
     *  saved at least one file in the last 30 days, i.e. auto recording is on. */
    fun recorderActive(ctx: Context): Boolean = try {
        val since = (System.currentTimeMillis() - RECENT_MS) / 1000
        ctx.contentResolver.query(
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, PROJECTION,
            "${MediaStore.Audio.Media.DATE_MODIFIED} > ?", arrayOf(since.toString()), null,
        )?.use { c ->
            val pathIdx = c.getColumnIndex(MediaStore.Audio.Media.RELATIVE_PATH)
            val nameIdx = c.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME)
            var found = false
            while (!found && c.moveToNext()) {
                found = isRecorderFile(
                    if (pathIdx >= 0) c.getString(pathIdx) ?: "" else "",
                    if (nameIdx >= 0) c.getString(nameIdx) ?: "" else "",
                )
            }
            found
        } ?: false
    } catch (_: Exception) {
        false // no audio permission
    }

    /**
     * Best match for a call: the recorder file saved closest to the call's end.
     * Returns null when no recording exists (yet, or recorder off for this call).
     */
    fun findForCall(ctx: Context, callStartMs: Long, durationSec: Int, phoneDigits: String): RecordingFile? {
        val callEndMs = callStartMs + durationSec * 1000L
        ownRecording(ctx, callStartMs, callEndMs)?.let { return it }
        val fromSec = (callStartMs - BEFORE_MS) / 1000
        val toSec = (callEndMs + AFTER_END_MS) / 1000
        val selection = "${MediaStore.Audio.Media.DATE_MODIFIED} BETWEEN ? AND ?"
        val args = arrayOf(fromSec.toString(), toSec.toString())

        val cursor = ctx.contentResolver.query(
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, PROJECTION, selection, args,
            "${MediaStore.Audio.Media.DATE_MODIFIED} ASC",
        ) ?: return null

        var best: RecordingFile? = null
        var bestDelta = Long.MAX_VALUE
        val last4 = phoneDigits.takeLast(4)
        cursor.use { c ->
            val idIdx = c.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
            val sizeIdx = c.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE)
            val mimeIdx = c.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE)
            val modIdx = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_MODIFIED)
            val pathIdx = c.getColumnIndex(MediaStore.Audio.Media.RELATIVE_PATH)
            val nameIdx = c.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME)
            while (c.moveToNext()) {
                val relPath = if (pathIdx >= 0) (c.getString(pathIdx) ?: "") else ""
                val name = if (nameIdx >= 0) (c.getString(nameIdx) ?: "") else ""
                if (!isRecorderFile(relPath, name)) continue
                val modMs = c.getLong(modIdx) * 1000
                var delta = Math.abs(modMs - callEndMs)
                // Most recorders put the number in the file name: a strong signal.
                if (last4.length == 4 && name.contains(last4)) delta = 0
                if (delta < bestDelta) {
                    bestDelta = delta
                    best = RecordingFile(
                        uri = Uri.withAppendedPath(
                            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, c.getLong(idIdx).toString(),
                        ),
                        sizeBytes = c.getLong(sizeIdx),
                        mimeType = c.getString(mimeIdx) ?: "audio/mpeg",
                        modifiedMs = modMs,
                    )
                }
            }
        }
        return best
    }

    /** The app's own recording (CallRecorderService) that started during this
     *  call: from ringing/dialling to hang-up, give or take a minute. */
    private fun ownRecording(ctx: Context, callStartMs: Long, callEndMs: Long): RecordingFile? {
        val (file, start) = CallRecordings.all(ctx)
            .filter { (_, start) -> start in (callStartMs - 60_000)..(callEndMs + 60_000) }
            .minByOrNull { (_, start) -> Math.abs(start - callStartMs) } ?: return null
        return RecordingFile(Uri.fromFile(file), file.length(), "audio/mp4", start)
    }

    /** After an upload: the app's own copy is no longer needed on the phone. */
    fun onUploaded(ctx: Context, rec: RecordingFile) {
        val path = rec.uri.path ?: return
        val file = java.io.File(path)
        if (rec.uri.scheme == "file" && CallRecordings.isOurs(ctx, file)) file.delete()
    }

    fun readBytes(ctx: Context, uri: Uri): ByteArray? =
        ctx.contentResolver.openInputStream(uri)?.use { it.readBytes() }
}
