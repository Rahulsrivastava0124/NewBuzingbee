package com.buzingbee.capture

import android.content.Context

/**
 * Small persisted state for the capture core: backend config (set by JS via the
 * bridge), the call-log high-water mark, the set of sourceCallIds whose recording
 * is already uploaded, and ledger counters for the Sync Status screen.
 *
 * SharedPreferences is enough here — the data is tiny and non-relational. If the
 * quarantine list grows complex, move to Room (see architecture §7).
 */
object CapturePrefs {
    private const val FILE = "bb_capture"

    private const val KEY_BASE_URL = "baseUrl"
    private const val KEY_TOKEN = "token"
    private const val KEY_DEVICE_ID = "deviceId"
    private const val KEY_HIGH_WATER = "highWaterMs"
    private const val KEY_UPLOADED = "uploadedSourceIds"
    private const val KEY_QUARANTINED = "quarantinedCount"
    private const val KEY_LAST_RECORDING = "lastRecordingMs"
    private const val KEY_PENDING_RECORDINGS = "pendingRecordings"
    private const val KEY_APP_CALLS = "appCalls"
    private const val APP_CALL_KEEP_MS = 7L * 24 * 3600 * 1000

    private fun prefs(ctx: Context) =
        ctx.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun setConfig(ctx: Context, baseUrl: String, token: String, deviceId: String) {
        prefs(ctx).edit()
            .putString(KEY_BASE_URL, baseUrl.trimEnd('/'))
            .putString(KEY_TOKEN, token)
            .putString(KEY_DEVICE_ID, deviceId)
            .apply()
    }

    fun baseUrl(ctx: Context): String = prefs(ctx).getString(KEY_BASE_URL, "") ?: ""
    fun token(ctx: Context): String = prefs(ctx).getString(KEY_TOKEN, "") ?: ""
    fun deviceId(ctx: Context): String = prefs(ctx).getString(KEY_DEVICE_ID, "") ?: ""
    fun isConfigured(ctx: Context): Boolean =
        baseUrl(ctx).isNotEmpty() && token(ctx).isNotEmpty() && deviceId(ctx).isNotEmpty()

    /** Signed out: nothing is synced, recorded or dialled for this user any more. */
    fun signOut(ctx: Context) {
        prefs(ctx).edit().remove(KEY_TOKEN).commit()
    }

    /** Only call-log rows newer than this (epoch ms) are synced. 0 = first run. */
    fun highWater(ctx: Context): Long = prefs(ctx).getLong(KEY_HIGH_WATER, 0L)
    fun setHighWater(ctx: Context, ms: Long) {
        if (ms > highWater(ctx)) prefs(ctx).edit().putLong(KEY_HIGH_WATER, ms).apply()
    }

    fun isUploaded(ctx: Context, sourceCallId: String): Boolean =
        uploadedIds(ctx).contains(sourceCallId)

    fun markUploaded(ctx: Context, sourceCallId: String) {
        val set = uploadedIds(ctx).toMutableSet()
        set.add(sourceCallId)
        prefs(ctx).edit().putStringSet(KEY_UPLOADED, set).apply()
    }

    private fun uploadedIds(ctx: Context): Set<String> =
        prefs(ctx).getStringSet(KEY_UPLOADED, emptySet()) ?: emptySet()

    fun uploadedCount(ctx: Context): Int = uploadedIds(ctx).size

    /** Start time (epoch ms) of the newest call whose recording was uploaded. */
    fun lastRecordingAt(ctx: Context): Long = prefs(ctx).getLong(KEY_LAST_RECORDING, 0L)
    fun setLastRecordingAt(ctx: Context, ms: Long) {
        if (ms > lastRecordingAt(ctx)) prefs(ctx).edit().putLong(KEY_LAST_RECORDING, ms).apply()
    }

    /** Calls whose recording file wasn't found yet (PendingRecording lines). */
    fun pendingRecordings(ctx: Context): Set<String> =
        prefs(ctx).getStringSet(KEY_PENDING_RECORDINGS, emptySet())?.toSet() ?: emptySet()
    fun setPendingRecordings(ctx: Context, entries: Set<String>) {
        prefs(ctx).edit().putStringSet(KEY_PENDING_RECORDINGS, HashSet(entries)).apply()
    }

    fun quarantined(ctx: Context): Int = prefs(ctx).getInt(KEY_QUARANTINED, 0)
    fun bumpQuarantined(ctx: Context) {
        prefs(ctx).edit().putInt(KEY_QUARANTINED, quarantined(ctx) + 1).apply()
    }

    fun clear(ctx: Context) {
        prefs(ctx).edit().clear().apply()
    }

    // Calls placed from the BuzingBee app ("last10|epochMs"), so the server can
    // tell them from calls dialled outside the app.
    private fun last10(phone: String) = phone.filter { it.isDigit() }.takeLast(10)

    fun markAppCall(ctx: Context, phone: String) {
        val now = System.currentTimeMillis()
        val keep = (prefs(ctx).getStringSet(KEY_APP_CALLS, emptySet()) ?: emptySet())
            .filter { (it.substringAfter('|').toLongOrNull() ?: 0L) > now - APP_CALL_KEEP_MS }
            .toMutableSet()
        keep.add("${last10(phone)}|$now")
        prefs(ctx).edit().putStringSet(KEY_APP_CALLS, keep).apply()
    }

    /** An outgoing call to this number that started within 2 min of the app placing it. */
    fun isAppCall(ctx: Context, phone: String, direction: String, startedAtMs: Long): Boolean {
        if (direction != "outbound") return false
        val digits = last10(phone)
        if (digits.isEmpty()) return false
        return (prefs(ctx).getStringSet(KEY_APP_CALLS, emptySet()) ?: emptySet()).any {
            it.substringBefore('|') == digits &&
                kotlin.math.abs(startedAtMs - (it.substringAfter('|').toLongOrNull() ?: 0L)) < 120_000
        }
    }
}
