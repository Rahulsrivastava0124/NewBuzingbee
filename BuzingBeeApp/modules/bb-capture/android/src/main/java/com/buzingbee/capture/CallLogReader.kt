package com.buzingbee.capture

import android.content.Context
import android.database.Cursor
import android.provider.CallLog
import org.json.JSONArray
import org.json.JSONObject

/** A captured call-log row, shaped for POST /api/mobile/call-logs. */
data class CallRow(
    val sourceCallId: String,
    val phone: String,
    val direction: String, // "outbound" | "inbound" | "missed"
    val callType: String, // the call log's own type; the server turns it into a result
    val startedAtMs: Long,
    val durationSec: Int,
    val simId: String,
)

/**
 * Reads the device call log past a high-water mark. Requires READ_CALL_LOG.
 * On a managed device the MDM grants this permission silently.
 */
object CallLogReader {

    private val PROJECTION = arrayOf(
        CallLog.Calls._ID,
        CallLog.Calls.NUMBER,
        CallLog.Calls.TYPE,
        CallLog.Calls.DATE,
        CallLog.Calls.DURATION,
        CallLog.Calls.PHONE_ACCOUNT_ID,
    )

    fun readSince(ctx: Context, sinceMs: Long, limit: Int = 200): List<CallRow> {
        val rows = ArrayList<CallRow>()
        val selection = "${CallLog.Calls.DATE} > ?"
        val args = arrayOf(sinceMs.toString())
        // No "LIMIT" in the sort order: newer Android rejects it there. The loop stops at limit.
        val order = "${CallLog.Calls.DATE} ASC"

        val cursor: Cursor = ctx.contentResolver.query(
            CallLog.Calls.CONTENT_URI, PROJECTION, selection, args, order,
        ) ?: return rows

        cursor.use { c ->
            val idIdx = c.getColumnIndexOrThrow(CallLog.Calls._ID)
            val numIdx = c.getColumnIndexOrThrow(CallLog.Calls.NUMBER)
            val typeIdx = c.getColumnIndexOrThrow(CallLog.Calls.TYPE)
            val dateIdx = c.getColumnIndexOrThrow(CallLog.Calls.DATE)
            val durIdx = c.getColumnIndexOrThrow(CallLog.Calls.DURATION)
            val simIdx = c.getColumnIndex(CallLog.Calls.PHONE_ACCOUNT_ID)
            while (rows.size < limit && c.moveToNext()) {
                rows.add(
                    CallRow(
                        sourceCallId = c.getLong(idIdx).toString(),
                        phone = c.getString(numIdx) ?: "",
                        direction = directionOf(c.getInt(typeIdx)),
                        callType = callTypeOf(c.getInt(typeIdx)),
                        startedAtMs = c.getLong(dateIdx),
                        durationSec = c.getInt(durIdx),
                        simId = if (simIdx >= 0) (c.getString(simIdx) ?: "") else "",
                    ),
                )
            }
        }
        return rows
    }

    private fun directionOf(type: Int): String = when (type) {
        CallLog.Calls.OUTGOING_TYPE -> "outbound"
        CallLog.Calls.MISSED_TYPE, CallLog.Calls.REJECTED_TYPE -> "missed"
        else -> "inbound" // INCOMING_TYPE and the rest
    }

    /** Android's call type, named. "rejected" = this phone declined an incoming
     *  call. Android does not record why an outgoing call went unanswered. */
    private fun callTypeOf(type: Int): String = when (type) {
        CallLog.Calls.INCOMING_TYPE -> "incoming"
        CallLog.Calls.OUTGOING_TYPE -> "outgoing"
        CallLog.Calls.MISSED_TYPE -> "missed"
        CallLog.Calls.VOICEMAIL_TYPE -> "voicemail"
        CallLog.Calls.REJECTED_TYPE -> "rejected"
        CallLog.Calls.BLOCKED_TYPE -> "blocked"
        CallLog.Calls.ANSWERED_EXTERNALLY_TYPE -> "external"
        else -> "other"
    }

    fun toJson(ctx: android.content.Context, rows: List<CallRow>): JSONArray {
        val arr = JSONArray()
        for (r in rows) {
            arr.put(
                JSONObject()
                    .put("sourceCallId", r.sourceCallId)
                    .put("phone", r.phone)
                    .put("direction", r.direction)
                    .put("callType", r.callType)
                    .put("startedAt", Iso.format(r.startedAtMs))
                    .put("durationSec", r.durationSec)
                    .put("simId", r.simId)
                    .put("viaApp", CapturePrefs.isAppCall(ctx, r.phone, r.direction, r.startedAtMs)),
            )
        }
        return arr
    }
}
