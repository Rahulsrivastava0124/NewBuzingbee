package com.buzingbee.capture

import android.Manifest
import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.media.MediaRecorder
import android.os.Build
import android.provider.Settings
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import androidx.core.content.ContextCompat
import java.io.File
import java.util.concurrent.Executors

/**
 * Records calls inside the app, so it works with any dialer (Google Phone keeps
 * its own recordings private). Android 10+ lets an app capture audio during a
 * call in the background only while it is an enabled accessibility service, so
 * the user turns on "BuzingBee call recording" once under Settings > Accessibility.
 *
 * Records from pick-up (OFFHOOK) to hang-up (IDLE) into app storage as
 * call_<startMs>.m4a. SyncManager matches the file to the call-log row by time,
 * uploads it, and deletes it (RecordingFinder). Nothing is read from the screen.
 *
 * Audio: VOICE_RECOGNITION, else MIC. How well the other person is heard depends
 * on the phone (clear on many, quieter on some unless on speaker).
 */
class CallRecorderService : AccessibilityService() {

    private var telephony: TelephonyManager? = null
    private var callback: Any? = null // TelephonyCallback (31+) or PhoneStateListener
    private var recorder: MediaRecorder? = null
    private var current: File? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        CallRecordings.cleanup(this)
        listenForCalls()
        DialLine.start(this) // this service outlives CaptureService on phones that close apps
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {} // not used: we only need the service running
    override fun onInterrupt() {}

    override fun onDestroy() {
        stopRecording()
        unlisten()
        super.onDestroy()
    }

    private fun onCallState(state: Int) {
        when (state) {
            TelephonyManager.CALL_STATE_OFFHOOK -> startRecording()
            TelephonyManager.CALL_STATE_IDLE -> stopRecording()
        }
    }

    private fun listenForCalls() {
        if (!granted(Manifest.permission.READ_PHONE_STATE)) {
            Log.w(TAG, "READ_PHONE_STATE not granted; can't see calls")
            return
        }
        val tm = getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
        telephony = tm
        if (Build.VERSION.SDK_INT >= 31) {
            val cb = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
                override fun onCallStateChanged(state: Int) = onCallState(state)
            }
            tm.registerTelephonyCallback(Executors.newSingleThreadExecutor(), cb)
            callback = cb
        } else {
            @Suppress("DEPRECATION")
            val l = object : PhoneStateListener() {
                @Deprecated("Deprecated in Java")
                override fun onCallStateChanged(state: Int, phoneNumber: String?) = onCallState(state)
            }
            @Suppress("DEPRECATION")
            tm.listen(l, PhoneStateListener.LISTEN_CALL_STATE)
            callback = l
        }
    }

    private fun unlisten() {
        val tm = telephony ?: return
        val cb = callback ?: return
        if (Build.VERSION.SDK_INT >= 31 && cb is TelephonyCallback) {
            tm.unregisterTelephonyCallback(cb)
        } else {
            @Suppress("DEPRECATION")
            tm.listen(cb as PhoneStateListener, PhoneStateListener.LISTEN_NONE)
        }
        callback = null
    }

    @Synchronized
    private fun startRecording() {
        if (recorder != null) return // already recording this call
        // Only once the user signed in and accepted recording (capture configured).
        if (!CapturePrefs.isConfigured(this) || !granted(Manifest.permission.RECORD_AUDIO)) return
        val file = CallRecordings.newPartFile(this)
        for (source in listOf(MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC)) {
            val r = newRecorder()
            try {
                r.setAudioSource(source)
                r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                r.setAudioChannels(1)
                r.setAudioSamplingRate(16000)
                r.setAudioEncodingBitRate(32000) // ~240 KB a minute
                r.setOutputFile(file.absolutePath)
                r.prepare()
                r.start()
                recorder = r
                current = file
                Log.i(TAG, "recording call (source $source)")
                return
            } catch (e: Exception) {
                Log.w(TAG, "audio source $source failed", e)
                r.release()
                file.delete()
            }
        }
    }

    @Synchronized
    private fun stopRecording() {
        val r = recorder ?: return
        recorder = null
        val file = current
        current = null
        try {
            r.stop()
            file?.let { CallRecordings.finish(it) } // .part -> .m4a: now it can be matched
        } catch (e: Exception) {
            file?.delete() // stopped too soon: no usable audio
        } finally {
            r.release()
        }
        // Upload soon, not at the next 15-minute pass. The phone writes the call
        // log a moment after hang-up, so wait a little first.
        Executors.newSingleThreadExecutor().execute {
            try {
                Thread.sleep(5000)
                SyncManager.syncNow(applicationContext)
            } catch (_: Throwable) {
            }
        }
    }

    private fun newRecorder(): MediaRecorder =
        if (Build.VERSION.SDK_INT >= 31) MediaRecorder(this) else @Suppress("DEPRECATION") MediaRecorder()

    private fun granted(perm: String) =
        ContextCompat.checkSelfPermission(this, perm) == PackageManager.PERMISSION_GRANTED

    companion object {
        private const val TAG = "BBRecorder"

        /** True when the user turned this service on in Accessibility settings. */
        fun isEnabled(ctx: Context): Boolean {
            val me = ComponentName(ctx, CallRecorderService::class.java).flattenToString()
            val on = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
            return on.split(':').any { it.equals(me, ignoreCase = true) }
        }
    }
}

/** The app's own call recordings: call_<startMs>.m4a in app storage. */
object CallRecordings {
    private const val KEEP_MS = 3L * 24 * 60 * 60 * 1000 // unmatched files are dropped after 3 days

    private fun dir(ctx: Context): File = File(ctx.filesDir, "call-recordings").apply { mkdirs() }

    /** Written while the call lasts; finish() gives it its final name. */
    fun newPartFile(ctx: Context): File = File(dir(ctx), "call_${System.currentTimeMillis()}.m4a.part")

    fun finish(part: File) {
        part.renameTo(File(part.parentFile, part.name.removeSuffix(".part")))
    }

    /** (file, recording start ms) for every finished recording. */
    fun all(ctx: Context): List<Pair<File, Long>> =
        dir(ctx).listFiles().orEmpty().filter { it.name.endsWith(".m4a") }.mapNotNull { f ->
            val start = f.name.removePrefix("call_").removeSuffix(".m4a").toLongOrNull() ?: return@mapNotNull null
            if (f.length() > 0) f to start else null
        }

    /** Drops recordings no call matched in time (e.g. capture was off). */
    fun cleanup(ctx: Context) {
        val cutoff = System.currentTimeMillis() - KEEP_MS
        dir(ctx).listFiles().orEmpty().filter { it.lastModified() < cutoff }.forEach { it.delete() }
    }

    fun isOurs(ctx: Context, file: File): Boolean = file.parentFile == dir(ctx)
}
