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
 * Finds the audio file the device's own call recorder wrote for a given call,
 * by scanning MediaStore.Audio for a file created around the call time.
 *
 * B1 model note (architecture §1): each phone model's recorder writes to its own
 * folder with its own naming. Narrow the match for the standardised model by
 * setting RECORDER_PATH_HINT (a substring of the recorder's folder) so we don't
 * pick up unrelated audio. Verify the exact path on the real device first.
 */
object RecordingFinder {

    // TODO(model): set to a substring of the standard phone's recorder output dir,
    // e.g. "Recordings/Call" or "MIUI/sound_recorder/call_rec". Empty = match any audio.
    private const val RECORDER_PATH_HINT = ""

    /** Reported in the health heartbeat: false until the hint above is set. */
    val isConfigured: Boolean get() = RECORDER_PATH_HINT.isNotEmpty()

    // How far from the call's start the recording's mtime may be, in ms.
    private const val MATCH_WINDOW_MS = 5 * 60 * 1000L

    private val PROJECTION = arrayOf(
        MediaStore.Audio.Media._ID,
        MediaStore.Audio.Media.SIZE,
        MediaStore.Audio.Media.MIME_TYPE,
        MediaStore.Audio.Media.DATE_MODIFIED, // seconds
        MediaStore.Audio.Media.RELATIVE_PATH,
        MediaStore.Audio.Media.DISPLAY_NAME,
    )

    /**
     * Best match for a call: the audio file whose mtime is closest to the call
     * start within MATCH_WINDOW_MS (and under the recorder path, if hinted).
     * Returns null when no recording exists (e.g. recorder off for this call).
     */
    fun findForCall(ctx: Context, callStartMs: Long, phoneDigits: String): RecordingFile? {
        val fromSec = (callStartMs - MATCH_WINDOW_MS) / 1000
        val toSec = (callStartMs + MATCH_WINDOW_MS) / 1000
        val selection = "${MediaStore.Audio.Media.DATE_MODIFIED} BETWEEN ? AND ?"
        val args = arrayOf(fromSec.toString(), toSec.toString())

        val cursor = ctx.contentResolver.query(
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, PROJECTION, selection, args,
            "${MediaStore.Audio.Media.DATE_MODIFIED} ASC",
        ) ?: return null

        var best: RecordingFile? = null
        var bestDelta = Long.MAX_VALUE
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
                if (RECORDER_PATH_HINT.isNotEmpty() &&
                    !relPath.contains(RECORDER_PATH_HINT, true) &&
                    !name.contains(RECORDER_PATH_HINT, true)
                ) continue
                // If the recorder encodes the number in the filename, prefer a name match.
                val last4 = phoneDigits.takeLast(4)
                val modMs = c.getLong(modIdx) * 1000
                var delta = Math.abs(modMs - callStartMs)
                if (last4.isNotEmpty() && name.contains(last4)) delta = 0 // strong signal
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

    fun readBytes(ctx: Context, uri: Uri): ByteArray? =
        ctx.contentResolver.openInputStream(uri)?.use { it.readBytes() }
}
