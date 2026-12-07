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

    fun quarantined(ctx: Context): Int = prefs(ctx).getInt(KEY_QUARANTINED, 0)
    fun bumpQuarantined(ctx: Context) {
        prefs(ctx).edit().putInt(KEY_QUARANTINED, quarantined(ctx) + 1).apply()
    }

    fun clear(ctx: Context) {
        prefs(ctx).edit().clear().apply()
    }
}
