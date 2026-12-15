package org.fortressofmuslim.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.data.AppConfigRepository
import org.fortressofmuslim.app.data.SettingsRepository
import org.fortressofmuslim.app.data.assetContent
import org.fortressofmuslim.app.playback.PlayerConnection
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.widget.Widgets
import org.fortressofmuslim.core.Content

class FortressApp : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    lateinit var content: Content
        private set
    lateinit var settings: SettingsRepository
        private set
    lateinit var appConfig: AppConfigRepository
        private set
    val player by lazy { PlayerConnection(this) }

    override fun onCreate() {
        super.onCreate()
        instance = this
        content = Content(assetContent(this))
        settings = SettingsRepository(this, scope)
        appConfig = AppConfigRepository(this, scope)
        createChannels()
        scope.launch {
            appConfig.refresh()
            // Warm the content most screens open with, off the main thread.
            content.duas
            content.quranIndex
        }
        scope.launch { Reminders.schedule(this@FortressApp) }
        // Keep the home-screen widget in step with the place and calculation settings.
        scope.launch {
            settings.state
                .map { listOf(it.place, it.method, it.asr, it.highLatitude, it.hijriAdjust, it.lastReadSurah, it.lastReadAyah) }
                .distinctUntilChanged()
                .collect { Widgets.updateAll(this@FortressApp) }
        }
    }

    private fun createChannels() {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_PRAYER, "Prayer reminders", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "A notification at each prayer time"
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_ADHKAR, "Morning and evening adhkar", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "A reminder after Fajr and Asr"
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_ADHAN, "Adhan", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Shows while the adhan plays, with a button to stop it"
                setSound(null, null)
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_SUNNAH, "Sunnah reminders", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "Al-Mulk after Isha, Al-Kahf on Friday, Sunnah fasts and Islamic dates"
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_DOWNLOADS, "Downloads", NotificationManager.IMPORTANCE_LOW).apply {
                description = "Progress while recitation downloads"
            },
        )
    }

    companion object {
        const val CHANNEL_PRAYER = "prayer"
        const val CHANNEL_ADHAN = "adhan"
        const val CHANNEL_SUNNAH = "sunnah"
        const val CHANNEL_ADHKAR = "adhkar"
        const val CHANNEL_DOWNLOADS = "downloads"
        lateinit var instance: FortressApp
            private set
    }
}
