package com.buzingbee.capture

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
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

    // Place a call directly (no dialer). Needs CALL_PHONE, which JS requests
    // before calling this. Returns false if the permission isn't granted so JS
    // can fall back to the dialer.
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
