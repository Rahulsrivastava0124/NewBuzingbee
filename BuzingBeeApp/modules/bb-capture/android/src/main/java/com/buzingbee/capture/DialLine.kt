package com.buzingbee.capture

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.os.PowerManager
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.util.Log
import androidx.core.content.ContextCompat
import org.json.JSONObject
import kotlin.concurrent.thread

/**
 * The website's Call button: this phone calls the lead by itself, app open or not. One
 * request to the server is kept open (GET /mobile/dial/next, answered after 45 s if nothing
 * happens). When a number comes, the phone says "calling" and dials only if the server still
 * wants it, so a number that arrives late is never called.
 *
 * Runs while the user is signed in, inside CaptureService's or CallRecorderService's process.
 * Reliable with the screen off only when battery optimisation is off for the app.
 */
object DialLine {
    private const val TAG = "BBDial"
    private const val READ_TIMEOUT_MS = 60_000 // longer than the server holds a request
    private const val RETRY_MIN_MS = 3_000L
    private const val RETRY_MAX_MS = 60_000L
    private const val JUST_CALLED_MS = 10_000L // the phone needs a moment to show it's on a call

    private var line: Thread? = null
    @Volatile private var lastCallAt = 0L

    @Synchronized
    fun start(context: Context) {
        val ctx = context.applicationContext
        if (line?.isAlive == true || !CapturePrefs.isConfigured(ctx)) return
        line = thread(name = "bb-dial", isDaemon = true) { listen(ctx) }
    }

    private fun listen(ctx: Context) {
        var retry = RETRY_MIN_MS
        while (CapturePrefs.isConfigured(ctx)) {
            val token = CapturePrefs.token(ctx)
            val ok = try {
                val res = Http.getJson("${CapturePrefs.baseUrl(ctx)}/mobile/dial/next", token, CapturePrefs.deviceId(ctx), READ_TIMEOUT_MS)
                // not for someone who signed out while it was on its way
                if (res.ok && token == CapturePrefs.token(ctx)) res.json().optJSONObject("dial")?.let { take(ctx, token, it) }
                res.ok
            } catch (e: Exception) {
                Log.i(TAG, "line dropped: ${e.message}")
                false
            }
            if (ok) {
                retry = RETRY_MIN_MS
            } else {
                Thread.sleep(retry)
                retry = (retry * 2).coerceAtMost(RETRY_MAX_MS)
            }
        }
    }

    @SuppressLint("MissingPermission", "WakelockTimeout")
    private fun take(ctx: Context, token: String, dial: JSONObject) {
        val phone = dial.optString("phone").filter { it.isDigit() || it == '+' }
        if (phone.isEmpty()) return
        val awake = (ctx.getSystemService(Context.POWER_SERVICE) as PowerManager)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "buzingbee:dial")
        awake.acquire(30_000)
        try {
            val said = when {
                !granted(ctx, Manifest.permission.CALL_PHONE) -> "permission"
                onCall(ctx) -> "busy"
                else -> "calling"
            }
            val wanted = Http.postJson(
                "${CapturePrefs.baseUrl(ctx)}/mobile/dial/${dial.optString("id")}/answer",
                token, CapturePrefs.deviceId(ctx), JSONObject().put("said", said),
            ).ok
            if (said != "calling" || !wanted) return
            CapturePrefs.markAppCall(ctx, phone)
            val tm = ctx.getSystemService(TelecomManager::class.java)
            val extras = Bundle()
            sim(ctx, tm, dial.optString("simId"))?.let { extras.putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, it) }
            // Unlike opening a call screen, this also works with the app closed or the phone locked
            tm.placeCall(Uri.fromParts("tel", phone, null), extras)
            lastCallAt = System.currentTimeMillis()
            syncAfterCall(ctx)
        } finally {
            if (awake.isHeld) awake.release()
        }
    }

    /** The SIM to call from, so the phone never stops to ask: the telecaller's own, else the
     *  one set for calls on the phone (null), else the first. */
    @SuppressLint("MissingPermission")
    private fun sim(ctx: Context, tm: TelecomManager, simId: String): PhoneAccountHandle? {
        if (!granted(ctx, Manifest.permission.READ_PHONE_STATE)) return null
        val sims = tm.callCapablePhoneAccounts
        sims.firstOrNull { simId.isNotEmpty() && it.id == simId }?.let { return it }
        return if (tm.getDefaultOutgoingPhoneAccount("tel") != null) null else sims.firstOrNull()
    }

    @SuppressLint("MissingPermission")
    private fun onCall(ctx: Context): Boolean =
        System.currentTimeMillis() - lastCallAt < JUST_CALLED_MS ||
            (granted(ctx, Manifest.permission.READ_PHONE_STATE) && ctx.getSystemService(TelecomManager::class.java).isInCall)

    /** Puts the call on the lead right after hang-up, not at the next 15-minute pass. */
    private fun syncAfterCall(ctx: Context) = thread(name = "bb-dial-sync", isDaemon = true) {
        try {
            do Thread.sleep(5_000) while (onCall(ctx))
            Thread.sleep(5_000) // the phone writes its call log a moment after hang-up
            SyncManager.syncNow(ctx)
        } catch (e: Exception) {
            Log.w(TAG, "sync after call failed", e)
        }
    }

    private fun granted(ctx: Context, perm: String) =
        ContextCompat.checkSelfPermission(ctx, perm) == PackageManager.PERMISSION_GRANTED
}
