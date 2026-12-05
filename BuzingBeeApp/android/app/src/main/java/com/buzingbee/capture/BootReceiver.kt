package com.buzingbee.capture

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Restarts the capture service after a reboot or an app update, but only if the
 * app is still configured (i.e. the user has logged in on this device). Register
 * for BOOT_COMPLETED, QUICKBOOT_POWERON and MY_PACKAGE_REPLACED in the manifest.
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (CapturePrefs.isConfigured(context.applicationContext)) {
            CaptureService.start(context.applicationContext)
        }
    }
}
