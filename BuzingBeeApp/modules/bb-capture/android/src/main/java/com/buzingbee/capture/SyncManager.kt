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

    /** One pass. Returns the ledger counts and whether the call-log sync worked. */
    private fun syncPass(ctx: Context): Pair<LedgerStatus, Boolean> {
        val base = CapturePrefs.baseUrl(ctx)
        val token = CapturePrefs.token(ctx)
        val deviceId = CapturePrefs.deviceId(ctx)

        val rows = try {
            CallLogReader.readSince(ctx, CapturePrefs.highWater(ctx))
        } catch (e: SecurityException) {
            Log.w(TAG, "READ_CALL_LOG not granted", e)
            return status(ctx, 0) to false
        }
        if (rows.isEmpty()) return status(ctx, 0) to true

        // 1) Push the call-log rows.
        val res = Http.postJson(
            "$base/mobile/call-logs", token, deviceId,
            JSONObject().put("rows", CallLogReader.toJson(rows)),
        )
        if (!res.ok) {
            Log.w(TAG, "call-logs sync failed: ${res.status} ${res.body}")
            return status(ctx, rows.size) to false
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

        // 2) Upload recordings for calls not yet uploaded.
        var pending = 0
        for (row in rows) {
            val callRecordId = callRecordIdBySource[row.sourceCallId] ?: continue
            if (CapturePrefs.isUploaded(ctx, row.sourceCallId)) continue
            try {
                if (uploadRecording(ctx, base, token, deviceId, callRecordId, row)) {
                    CapturePrefs.markUploaded(ctx, row.sourceCallId)
                    CapturePrefs.setLastRecordingAt(ctx, row.startedAtMs)
                } else {
                    pending += 1
                }
            } catch (e: Exception) {
                Log.w(TAG, "recording upload failed for ${row.sourceCallId}", e)
                CapturePrefs.bumpQuarantined(ctx)
            }
        }
        return status(ctx, pending) to true
    }

    /** presign -> PUT to R2 -> confirm. Returns false (leaves pending) when no
     *  recording file exists yet; throws on a hard error (caller quarantines). */
    private fun uploadRecording(
        ctx: Context, base: String, token: String, deviceId: String,
        callRecordId: String, row: CallRow,
    ): Boolean {
        val file = RecordingFinder.findForCall(ctx, row.startedAtMs, digits(row.phone)) ?: return false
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
        return true
    }

    private fun digits(phone: String): String = phone.filter { it.isDigit() }

    private fun status(ctx: Context, pending: Int) =
        LedgerStatus(pending, CapturePrefs.uploadedCount(ctx), CapturePrefs.quarantined(ctx))
}
