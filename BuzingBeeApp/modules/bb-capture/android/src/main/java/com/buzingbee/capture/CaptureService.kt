package com.buzingbee.capture

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import androidx.core.app.NotificationCompat

/**
 * Long-lived foreground service that runs a sync pass on a background thread
 * every SYNC_INTERVAL_MS. On a managed device, the MDM exempts it from battery
 * optimization and auto-starts it, so it keeps running. START_STICKY + the
 * BootReceiver bring it back after a kill or reboot.
 *
 * Foreground type is dataSync (declare FOREGROUND_SERVICE_DATA_SYNC in the
 * manifest, see AndroidManifest.additions.xml).
 */
class CaptureService : Service() {

    private lateinit var worker: HandlerThread
    private lateinit var handler: Handler

    private val tick = object : Runnable {
        override fun run() {
            try {
                SyncManager.syncNow(applicationContext)
            } catch (_: Throwable) {
                // Never let a sync failure crash the service.
            }
            handler.postDelayed(this, SYNC_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        worker = HandlerThread("bb-capture").also { it.start() }
        handler = Handler(worker.looper)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        startForeground(NOTIFICATION_ID, buildNotification())
        DialLine.start(this) // the website's Call button
        handler.removeCallbacks(tick)
        handler.post(tick) // run one pass now, then on the interval
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(tick)
        worker.quitSafely()
        super.onDestroy()
    }

    /** Android 15 stops a sync service after 6 hours in the background, and closes the app if
     *  it doesn't stop itself. */
    override fun onTimeout(startId: Int, fgsType: Int) = stopSelf()

    override fun onBind(intent: Intent?): IBinder? = null

    private fun buildNotification(): Notification {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
                mgr.createNotificationChannel(
                    NotificationChannel(CHANNEL_ID, "Call sync", NotificationManager.IMPORTANCE_LOW),
                )
            }
        }
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("BuzingBee")
            .setContentText("Syncing your calls")
            .setSmallIcon(applicationInfo.icon)
            .setOngoing(true)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "bb_capture"
        private const val NOTIFICATION_ID = 4201
        private const val SYNC_INTERVAL_MS = 15 * 60 * 1000L // 15 min
        const val ACTION_STOP = "com.buzingbee.capture.STOP"

        fun start(ctx: Context) {
            val i = Intent(ctx, CaptureService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(i)
            else ctx.startService(i)
        }

        fun stop(ctx: Context) {
            ctx.startService(Intent(ctx, CaptureService::class.java).setAction(ACTION_STOP))
        }
    }
}
