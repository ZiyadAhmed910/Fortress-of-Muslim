package org.fortressofmuslim.app.reminders

import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.MainActivity
import org.fortressofmuslim.app.R
import org.fortressofmuslim.core.QuranAudio
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * The adhan at prayer time. The recording is fetched once from the media host and kept on the
 * phone, so it plays offline. Until that file exists (or if it can't be fetched), the phone's
 * own notification sound plays instead, so a prayer is never silent by mistake.
 */
object Adhan {
    /** Where the app looks for the recording. The file has to be uploaded there first. */
    val URL_PATH = "${QuranAudio.MEDIA_HOST}/adhan/adhan.mp3"

    fun file(context: Context) = File(context.filesDir, "adhan/adhan.mp3")

    /** True when the phone is set to ring out loud: not silent, not vibrate, not Do Not Disturb. */
    fun phoneRings(context: Context): Boolean {
        val audio = context.getSystemService(AudioManager::class.java)
        val notes = context.getSystemService(NotificationManager::class.java)
        return audio.ringerMode == AudioManager.RINGER_MODE_NORMAL &&
            notes.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL
    }

    /** Fetches the recording if the phone doesn't have it yet. Quietly does nothing on failure. */
    suspend fun ensureDownloaded(context: Context) = withContext(Dispatchers.IO) {
        val target = file(context)
        if (target.exists() && target.length() > 10_000) return@withContext
        runCatching {
            val conn = URL(URL_PATH).openConnection() as HttpURLConnection
            conn.connectTimeout = 15_000
            conn.readTimeout = 30_000
            try {
                if (conn.responseCode != 200) return@runCatching
                val type = conn.contentType.orEmpty()
                if (!type.startsWith("audio") && type != "application/octet-stream") return@runCatching
                target.parentFile?.mkdirs()
                val part = File(target.parentFile, "adhan.part")
                conn.inputStream.use { input -> part.outputStream().use { input.copyTo(it) } }
                if (part.length() > 10_000) part.renameTo(target) else part.delete()
            } finally {
                conn.disconnect()
            }
        }
    }

    /** Starts the adhan for [kind] (a prayer key, or "test" from Settings). */
    fun start(context: Context, kind: String, label: String, clock: String) {
        val intent = Intent(context, AdhanService::class.java)
            .putExtra(Reminders.EXTRA_KIND, kind)
            .putExtra(EXTRA_LABEL, label)
            .putExtra(EXTRA_CLOCK, clock)
        ContextCompat.startForegroundService(context, intent)
    }

    fun stop(context: Context) {
        context.startService(Intent(context, AdhanService::class.java).setAction(ACTION_STOP))
    }

    const val ACTION_STOP = "org.fortressofmuslim.app.adhan.STOP"
    const val EXTRA_LABEL = "label"
    const val EXTRA_CLOCK = "clock"
    const val NOTIFICATION_ID = 7110
}

/**
 * Plays the adhan as a short foreground service, with a notification that can stop it.
 * Audio uses the alarm volume and asks other audio (such as a recitation) to pause for it.
 */
class AdhanService : Service() {
    private var player: MediaPlayer? = null
    private var focus: AudioFocusRequest? = null
    private var kind = ""
    private var label = ""
    private var clock = ""
    private val handler = Handler(Looper.getMainLooper())
    private val giveUp = Runnable { finish() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == Adhan.ACTION_STOP) {
            finish()
            return START_NOT_STICKY
        }
        kind = intent?.getStringExtra(Reminders.EXTRA_KIND) ?: "test"
        label = intent?.getStringExtra(Adhan.EXTRA_LABEL) ?: "Adhan"
        clock = intent?.getStringExtra(Adhan.EXTRA_CLOCK).orEmpty()
        val started = runCatching {
            ServiceCompat.startForeground(
                this, Adhan.NOTIFICATION_ID, notification(playing = true),
                if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0,
            )
        }.isSuccess
        if (!started) {
            // Android didn't let the adhan start from the background (usually because exact
            // alarms are off). The prayer notification still comes, with its own sound.
            postReminder()
            stopSelf()
            return START_NOT_STICKY
        }
        play()
        return START_NOT_STICKY
    }

    private fun play() {
        player?.release()
        val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()
        val audio = getSystemService(AudioManager::class.java)
        focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attributes)
            .setOnAudioFocusChangeListener { change -> if (change == AudioManager.AUDIOFOCUS_LOSS) finish() }
            .build()
            .also { audio.requestAudioFocus(it) }
        val recorded = Adhan.file(this)
        val source: Uri = if (recorded.exists()) Uri.fromFile(recorded)
        else RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        player = runCatching {
            MediaPlayer().apply {
                setAudioAttributes(attributes)
                setDataSource(this@AdhanService, source)
                isLooping = false
                setOnCompletionListener { finish() }
                setOnErrorListener { _, _, _ -> finish(); true }
                prepare()
                start()
            }
        }.getOrNull()
        if (player == null) finish()
        // An adhan runs about three to four minutes. Never hold on longer than this.
        handler.postDelayed(giveUp, 6 * 60_000L)
    }

    private var finished = false

    private fun finish() {
        if (finished) return
        finished = true
        handler.removeCallbacks(giveUp)
        runCatching { player?.stop() }
        player?.release()
        player = null
        focus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
        focus = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        // Leave the plain prayer notification behind, as when the adhan is off.
        if (kind != "test" && kind.isNotEmpty()) postReminder()
        stopSelf()
    }

    override fun onDestroy() {
        if (!finished) {
            finished = true
            handler.removeCallbacks(giveUp)
            player?.release()
            focus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
        }
        super.onDestroy()
    }

    private fun postReminder() {
        if (kind == "test") return
        runCatching {
            NotificationManagerCompat.from(this).notify(kind.hashCode(), Reminders.prayerNotification(this, kind, label, clock, silent = true))
        }
    }

    private fun notification(playing: Boolean) = NotificationCompat.Builder(this, FortressApp.CHANNEL_ADHAN)
        .setSmallIcon(R.drawable.ic_notification)
        .setContentTitle(if (clock.isNotEmpty()) "$label — $clock" else label)
        .setContentText(if (kind == "test") "Playing the adhan." else "It is time for $label.")
        .setContentIntent(Reminders.openPrayer(this, kind))
        .setDeleteIntent(stopIntent())
        .setOngoing(playing)
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setSilent(true)
        .addAction(0, "Stop adhan", stopIntent())
        .build()

    private fun stopIntent(): PendingIntent = PendingIntent.getService(
        this, 7111, Intent(this, AdhanService::class.java).setAction(Adhan.ACTION_STOP),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}
