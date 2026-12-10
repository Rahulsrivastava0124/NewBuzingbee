package com.buzingbee.capture

import android.content.Context
import android.util.Log
import org.json.JSONObject

/** Counts returned to JS for the Sync Status screen. */
data class LedgerStatus(val pending: Int, val uploaded: Int, val quarantined: Int)

/**
 * Orchestrates one sync pass: push new call-log rows to the backend, then upload
 * any recordings for the calls that just synced. Idempotent — the backend dedupes
 * on {device, sourceCallId}, and we track uploaded ids locally, so running this
 * repeatedly is safe. Called by CaptureService (periodic) and by JS (syncNow).
 */
object SyncManager {
    private const val TAG = "BBSync"

    @Synchronized
    fun syncNow(ctx: Context): LedgerStatus {
        if (!CapturePrefs.isConfigured(ctx)) return status(ctx, 0)
        val (result, ok) = try {
            syncPass(ctx)
        } catch (e: Exception) {
            Log.w(TAG, "sync pass failed", e)
            status(ctx, 0) to false
        }
        sendHeartbeat(ctx, result, ok)
        return result
    }

    /** Reports health after every pass. A 403 means a manager revoked this
     *  phone: stop the service and forget the config so capture stops. */
    private fun sendHeartbeat(ctx: Context, status: LedgerStatus, syncOk: Boolean) {
        try {
            val res = Http.postJson(
                "${CapturePrefs.baseUrl(ctx)}/mobile/devices/heartbeat",
                CapturePrefs.token(ctx), CapturePrefs.deviceId(ctx),
                Health.snapshot(ctx, status, syncOk),
            )
            if (res.status == 403) {
                Log.w(TAG, "device revoked by admin; stopping capture")
                CapturePrefs.clear(ctx)
                CaptureService.stop(ctx)
            } else if (!res.ok) {
                Log.w(TAG, "heartbeat failed: ${res.status}")
            }
        } catch (e: Exception) {
            Log.w(TAG, "heartbeat failed", e)
        }
    }

    private const val BATCH = 200
    private const val MAX_BATCHES = 20 // a pass sends at most 4000 calls; the rest next pass
    private const val FIRST_SYNC_DAYS = 30L
    private const val PENDING_MAX_MS = 24 * 60 * 60 * 1000L

    /** One pass: sends batches until the call log is caught up, so a backlog
     *  (fresh install, long offline) lands now instead of 200 calls per 15 min.
     *  Returns the ledger counts and whether the call-log sync worked. */
    private fun syncPass(ctx: Context): Pair<LedgerStatus, Boolean> {
        var unsent = 0
        var ok = true
        for (i in 0 until MAX_BATCHES) {
            val batch = syncBatch(ctx)
            if (!batch.ok) { unsent = batch.pending; ok = false; break }
            if (batch.read < BATCH) break // caught up
        }
        // Recordings the phone's recorder hadn't saved yet at an earlier pass.
        retryPendingRecordings(ctx)
        return status(ctx, unsent + CapturePrefs.pendingRecordings(ctx).size) to ok
    }

    /** Tries again the recordings that weren't found yet. Gives up on a call after
     *  a day (its recorder was off), or when the upload fails hard. */
    private fun retryPendingRecordings(ctx: Context) {
        val base = CapturePrefs.baseUrl(ctx)
        val token = CapturePrefs.token(ctx)
        val deviceId = CapturePrefs.deviceId(ctx)
        val now = System.currentTimeMillis()
        val keep = HashSet<String>()
        for (entry in CapturePrefs.pendingRecordings(ctx)) {
            val p = PendingRecording.parse(entry) ?: continue
            if (now - p.row.startedAtMs > PENDING_MAX_MS || CapturePrefs.isUploaded(ctx, p.row.sourceCallId)) continue
            try {
                if (uploadRecording(ctx, base, token, deviceId, p.callRecordId, p.row)) {
                    CapturePrefs.markUploaded(ctx, p.row.sourceCallId)
                    CapturePrefs.setLastRecordingAt(ctx, p.row.startedAtMs)
                } else {
                    keep.add(entry)
                }
            } catch (e: Exception) {
                Log.w(TAG, "recording upload failed for ${p.row.sourceCallId}", e)
                CapturePrefs.bumpQuarantined(ctx)
            }
        }
        CapturePrefs.setPendingRecordings(ctx, keep)
    }

    /** read = call-log rows read (a full batch means more may be waiting);
     *  pending = calls not sent when the batch failed. */
    private data class Batch(val read: Int, val pending: Int, val ok: Boolean)

    /** Calls before this are never sent. A fresh install (no high-water mark)
     *  starts 30 days back, not at the oldest call the phone has ever logged. */
    private fun syncFrom(ctx: Context): Long =
        CapturePrefs.highWater(ctx).takeIf { it > 0 }
            ?: (System.currentTimeMillis() - FIRST_SYNC_DAYS * 24 * 60 * 60 * 1000)

    /** One batch: push up to BATCH call-log rows, then their recordings. */
    private fun syncBatch(ctx: Context): Batch {
        val base = CapturePrefs.baseUrl(ctx)
        val token = CapturePrefs.token(ctx)
        val deviceId = CapturePrefs.deviceId(ctx)

        val rows = try {
            CallLogReader.readSince(ctx, syncFrom(ctx), BATCH)
        } catch (e: SecurityException) {
            Log.w(TAG, "READ_CALL_LOG not granted", e)
            return Batch(0, 0, false)
        }
        if (rows.isEmpty()) return Batch(0, 0, true)

        // 1) Push the call-log rows.
        val res = Http.postJson(
            "$base/mobile/call-logs", token, deviceId,
            JSONObject().put("rows", CallLogReader.toJson(ctx, rows)),
        )
        if (!res.ok) {
            Log.w(TAG, "call-logs sync failed: ${res.status} ${res.body}")
            return Batch(rows.size, rows.size, false)
        }

        // Advance the high-water mark past everything we just sent.
        CapturePrefs.setHighWater(ctx, rows.maxOf { it.startedAtMs })

        // Map sourceCallId -> callRecordId from the response so we can attach recordings.
        val callRecordIdBySource = HashMap<String, String>()
        val results = res.json().optJSONArray("results")
        if (results != null) {
            for (i in 0 until results.length()) {
                val r = results.getJSONObject(i)
                val sid = r.optString("sourceCallId")
                val crid = r.optString("callRecordId")
                if (sid.isNotEmpty() && crid.isNotEmpty()) callRecordIdBySource[sid] = crid
            }
        }

        // 2) Queue recordings for the calls that were answered (a call nobody picked
        //    up has nothing to record). retryPendingRecordings uploads them, now
        //    and on later passes, since the recorder may still be saving the file.
        val queue = CapturePrefs.pendingRecordings(ctx).toMutableSet()
        for (row in rows) {
            if (row.durationSec <= 0 || CapturePrefs.isUploaded(ctx, row.sourceCallId)) continue
            val callRecordId = callRecordIdBySource[row.sourceCallId] ?: continue
            queue.add(PendingRecording(callRecordId, row).encode())
        }
        CapturePrefs.setPendingRecordings(ctx, queue)
        return Batch(rows.size, 0, true)
    }

    /** presign -> PUT to R2 -> confirm. Returns false (leaves pending) when no
     *  recording file exists yet; throws on a hard error (caller quarantines). */
    private fun uploadRecording(
        ctx: Context, base: String, token: String, deviceId: String,
        callRecordId: String, row: CallRow,
    ): Boolean {
        val file = RecordingFinder.findForCall(ctx, row.startedAtMs, row.durationSec, digits(row.phone)) ?: return false
        val bytes = RecordingFinder.readBytes(ctx, file.uri) ?: return false

        val presign = Http.postJson(
            "$base/mobile/recordings/presign", token, deviceId,
            JSONObject()
                .put("callRecordId", callRecordId)
                .put("contentType", file.mimeType)
                .put("bytes", file.sizeBytes),
        )
        if (presign.status == 403) {
            // Consent not given yet — not an error; try again after the user accepts.
            Log.i(TAG, "recording skipped: consent pending")
            return false
        }
        if (!presign.ok) throw RuntimeException("presign ${presign.status}: ${presign.body}")

        val signedUrl = presign.json().optString("url")
        val key = presign.json().optString("key")
        if (signedUrl.isEmpty() || key.isEmpty()) throw RuntimeException("presign missing url/key")

        val put = Http.putBytes(signedUrl, file.mimeType, bytes)
        if (!put.ok) throw RuntimeException("R2 PUT ${put.status}")

        val confirm = Http.postJson(
            "$base/mobile/recordings/confirm", token, deviceId,
            JSONObject().put("callRecordId", callRecordId).put("key", key),
        )
        if (!confirm.ok) throw RuntimeException("confirm ${confirm.status}: ${confirm.body}")
        RecordingFinder.onUploaded(ctx, file)
        return true
    }

    private fun digits(phone: String): String = phone.filter { it.isDigit() }

    private fun status(ctx: Context, pending: Int) =
        LedgerStatus(pending, CapturePrefs.uploadedCount(ctx), CapturePrefs.quarantined(ctx))
}

/** A call whose recording isn't uploaded yet, kept in prefs as one line. */
private data class PendingRecording(val callRecordId: String, val row: CallRow) {
    fun encode() = listOf(row.sourceCallId, callRecordId, row.startedAtMs, row.durationSec, row.phone).joinToString("|")

    companion object {
        fun parse(s: String): PendingRecording? {
            val f = s.split("|", limit = 5)
            if (f.size < 5) return null
            val started = f[2].toLongOrNull() ?: return null
            val row = CallRow(f[0], f[4], "", "", started, f[3].toIntOrNull() ?: 0, "")
            return PendingRecording(f[1], row)
        }
    }
}
