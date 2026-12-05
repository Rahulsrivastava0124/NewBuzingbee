package com.buzingbee.capture

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.Arguments

/**
 * RN bridge for the capture core. JS calls start() after login (passing the API
 * base URL, JWT and device id), stop() on logout, and syncNow()/getLedgerStatus()
 * for the Sync Status screen.
 */
class BBCaptureModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BBCapture"

    @ReactMethod
    fun start(baseUrl: String, token: String, deviceId: String, promise: Promise) {
        try {
            CapturePrefs.setConfig(reactContext, baseUrl, token, deviceId)
            CaptureService.start(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("start_failed", e)
        }
    }

    @ReactMethod
    fun stop(promise: Promise) {
        try {
            CaptureService.stop(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("stop_failed", e)
        }
    }

    /** Run a sync pass off the JS thread and resolve the ledger counts. */
    @ReactMethod
    fun syncNow(promise: Promise) {
        Thread {
            try {
                val s = SyncManager.syncNow(reactContext.applicationContext)
                promise.resolve(toMap(s))
            } catch (e: Exception) {
                promise.reject("sync_failed", e)
            }
        }.start()
    }

    @ReactMethod
    fun getLedgerStatus(promise: Promise) {
        val ctx = reactContext.applicationContext
        promise.resolve(
            Arguments.createMap().apply {
                putInt("pending", 0) // only known after a sync pass
                putInt("uploaded", CapturePrefs.uploadedCount(ctx))
                putInt("quarantined", CapturePrefs.quarantined(ctx))
                putBoolean("configured", CapturePrefs.isConfigured(ctx))
            },
        )
    }

    private fun toMap(s: LedgerStatus): WritableMap = Arguments.createMap().apply {
        putInt("pending", s.pending)
        putInt("uploaded", s.uploaded)
        putInt("quarantined", s.quarantined)
    }
}
