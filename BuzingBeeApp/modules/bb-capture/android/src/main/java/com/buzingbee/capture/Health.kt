package com.buzingbee.capture

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * Snapshot of the phone's capture health, sent to the backend after every sync
 * pass (SyncManager) so managers can see which phones stopped syncing/recording.
 */
object Health {
    private fun granted(ctx: Context, perm: String) =
        ContextCompat.checkSelfPermission(ctx, perm) == PackageManager.PERMISSION_GRANTED

    fun permissions(ctx: Context): JSONObject = JSONObject()
        .put("callLog", granted(ctx, Manifest.permission.READ_CALL_LOG))
        .put(
            "audio",
            if (Build.VERSION.SDK_INT >= 33) granted(ctx, Manifest.permission.READ_MEDIA_AUDIO)
            else granted(ctx, Manifest.permission.READ_EXTERNAL_STORAGE),
        )
        .put("callPhone", granted(ctx, Manifest.permission.CALL_PHONE))
        .put(
            "notifications",
            // Before Android 13 notifications need no runtime permission.
            Build.VERSION.SDK_INT < 33 || granted(ctx, Manifest.permission.POST_NOTIFICATIONS),
        )
        .put("location", hasLocation(ctx))
        .put("backgroundLocation", hasBackgroundLocation(ctx))

    private fun hasLocation(ctx: Context) =
        granted(ctx, Manifest.permission.ACCESS_FINE_LOCATION) ||
            granted(ctx, Manifest.permission.ACCESS_COARSE_LOCATION)

    // "Allow all the time": needed to read location while the app is closed.
    // Before Android 10 there is no separate background permission.
    private fun hasBackgroundLocation(ctx: Context) =
        hasLocation(ctx) &&
            (Build.VERSION.SDK_INT < 29 || granted(ctx, Manifest.permission.ACCESS_BACKGROUND_LOCATION))

    /** The name set on the phone (Settings > About phone), else the model. */
    fun deviceName(ctx: Context): String =
        Settings.Global.getString(ctx.contentResolver, Settings.Global.DEVICE_NAME)
            ?.takeIf { it.isNotBlank() } ?: Build.MODEL

    private const val FRESH_MS = 10 * 60 * 1000L // a cached fix younger than this is good enough
    private const val FIX_WAIT_S = 20L
    private val fixExecutor = Executors.newSingleThreadExecutor()

    /** Best location we can get now: a recent cached fix, else a new one (waits up to
     *  20 s), else the newest cached one. Null without permission or any fix. */
    @SuppressLint("MissingPermission")
    fun location(ctx: Context): Location? {
        if (!hasLocation(ctx)) return null
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val providers = lm.getProviders(true)
        val cached = providers
            .mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            .maxByOrNull { it.time }
        if (cached != null && System.currentTimeMillis() - cached.time < FRESH_MS) return cached
        if (Build.VERSION.SDK_INT < 30) return cached
        val provider = listOf("fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)
            .firstOrNull { it in providers } ?: return cached
        var fresh: Location? = null
        val done = CountDownLatch(1)
        try {
            lm.getCurrentLocation(provider, null, fixExecutor) { fresh = it; done.countDown() }
            done.await(FIX_WAIT_S, TimeUnit.SECONDS)
        } catch (_: Exception) {
        }
        return fresh ?: cached
    }

    /** Area name for a fix, e.g. "Andheri West, Mumbai". Best effort: "" if offline. */
    private fun place(ctx: Context, loc: Location): String = try {
        if (!Geocoder.isPresent()) "" else {
            @Suppress("DEPRECATION")
            val a = Geocoder(ctx, Locale.getDefault()).getFromLocation(loc.latitude, loc.longitude, 1)?.firstOrNull()
            listOfNotNull(a?.subLocality, a?.locality).distinct().joinToString(", ")
        }
    } catch (_: Exception) {
        ""
    }

    private fun locationJson(ctx: Context): Any {
        val loc = location(ctx) ?: return JSONObject.NULL
        return JSONObject()
            .put("lat", loc.latitude)
            .put("lng", loc.longitude)
            .put("accuracyM", if (loc.hasAccuracy()) loc.accuracy.toDouble() else JSONObject.NULL)
            .put("at", Iso.format(loc.time))
            .put("place", place(ctx, loc))
    }

    /** True when battery optimisation is off for us, so the sync service isn't killed. */
    fun batteryExempt(ctx: Context): Boolean {
        val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
        return pm.isIgnoringBatteryOptimizations(ctx.packageName)
    }

    fun appVersion(ctx: Context): String = try {
        ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: ""
    } catch (e: Exception) {
        ""
    }

    fun snapshot(ctx: Context, status: LedgerStatus, lastSyncOk: Boolean): JSONObject {
        val lastCall = CapturePrefs.highWater(ctx)
        val lastRec = CapturePrefs.lastRecordingAt(ctx)
        return JSONObject()
            .put("lastSyncOk", lastSyncOk)
            .put("pending", status.pending)
            .put("uploaded", status.uploaded)
            .put("quarantined", status.quarantined)
            .put("lastCallAt", if (lastCall > 0) Iso.format(lastCall) else JSONObject.NULL)
            .put("lastRecordingAt", if (lastRec > 0) Iso.format(lastRec) else JSONObject.NULL)
            .put("permissions", permissions(ctx))
            .put("recorderConfigured", RecordingFinder.isConfigured)
            .put("batteryExempt", batteryExempt(ctx))
            .put("appVersion", appVersion(ctx))
            .put("deviceName", deviceName(ctx))
            .put("location", locationJson(ctx))
    }
}
