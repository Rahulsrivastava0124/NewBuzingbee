package com.buzingbee.capture

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.PowerManager
import androidx.core.content.ContextCompat
import org.json.JSONObject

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
    }
}
