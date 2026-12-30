package com.buzingbee.capture

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.core.content.ContextCompat
import android.Manifest
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Expo module bridge for the capture core. JS calls start() after login (passing the
 * API base URL, JWT and device id), stop() on logout, and syncNow()/getLedgerStatus()
 * for the Sync Status screen. AsyncFunctions run off the JS thread.
 */
class BBCaptureModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("BBCapture")

    AsyncFunction("start") { baseUrl: String, token: String, deviceId: String ->
      CapturePrefs.setConfig(ctx, baseUrl, token, deviceId)
      CaptureService.start(ctx)
      true
    }

    AsyncFunction("stop") {
      CapturePrefs.signOut(ctx)
      CaptureService.stop(ctx)
      true
    }

    AsyncFunction("syncNow") {
      val s = SyncManager.syncNow(ctx)
      mapOf("pending" to s.pending, "uploaded" to s.uploaded, "quarantined" to s.quarantined)
    }

    AsyncFunction("getLedgerStatus") {
      mapOf(
        "pending" to 0, // only known after a sync pass
        "uploaded" to CapturePrefs.uploadedCount(ctx),
        "quarantined" to CapturePrefs.quarantined(ctx),
        "configured" to CapturePrefs.isConfigured(ctx),
      )
    }

    // Android ID: stays the same across reinstalls (same signing key), so the
    // server can tell a reinstalled app is the same phone.
    Function("hardwareId") {
      Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ANDROID_ID) ?: ""
    }

    // In-app call recording (CallRecorderService): is it on, and the settings
    // screens the user needs to turn it on.
    AsyncFunction("recorderStatus") {
      mapOf(
        "accessibility" to CallRecorderService.isEnabled(ctx),
        "microphone" to (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) ==
          PackageManager.PERMISSION_GRANTED),
        "battery" to Health.batteryExempt(ctx),
      )
    }

    // The phone's own "Let app always run in background?" question
    AsyncFunction("askBattery") {
      ctx.startActivity(
        Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${ctx.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
      true
    }

    AsyncFunction("openAccessibilitySettings") {
      ctx.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      true
    }

    // App info: where Android 13+ hides "Allow restricted settings" for apps not
    // installed from a store, and where a denied permission is turned back on.
    AsyncFunction("openAppSettings") {
      ctx.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
      true
    }

    // Place a call directly (no dialer). Needs CALL_PHONE, which JS requests
    // before calling this. Returns false if the permission isn't granted so JS
    // can fall back to the dialer.
    // Remember a call placed from the app (direct or via the dialer)
    Function("markAppCall") { phone: String -> CapturePrefs.markAppCall(ctx, phone) }

    AsyncFunction("call") { phone: String ->
      val granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) ==
        PackageManager.PERMISSION_GRANTED
      if (!granted) {
        false
      } else {
        val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$phone"))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(intent)
        true
      }
    }
  }
}
