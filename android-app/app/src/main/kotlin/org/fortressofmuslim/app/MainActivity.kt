package org.fortressofmuslim.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.flow.MutableStateFlow
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.ui.AppRoot
import org.fortressofmuslim.app.ui.theme.FortressTheme

class MainActivity : ComponentActivity() {
    /** A screen to open, from a shortcut or a reminder: "prayer", "qibla", "duas/morning", … */
    private val pendingScreen = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = application as FortressApp
        pendingScreen.value = screenFrom(intent)
        publishShortcuts()
        app.player.connect()
        setContent {
            val settings by app.settings.state.collectAsStateWithLifecycle()
            FortressTheme(settings.theme) {
                AppRoot(pendingScreen = pendingScreen)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        screenFrom(intent)?.let { pendingScreen.value = it }
    }

    private fun screenFrom(intent: Intent?): String? =
        intent?.getStringExtra(Reminders.EXTRA_SCREEN) ?: intent?.data?.takeIf { it.scheme == "fortress" }?.path?.trim('/')

    /** The same four shortcuts the PWA manifest offers on a long press of the icon. */
    private fun publishShortcuts() {
        val shortcuts = listOf("prayer" to "Prayer Times", "qibla" to "Qibla", "tasbih" to "Tasbih", "quran" to "Quran").map { (id, label) ->
            ShortcutInfoCompat.Builder(this, id)
                .setShortLabel(label)
                .setIcon(IconCompat.createWithResource(this, R.mipmap.ic_launcher))
                .setIntent(Intent(this, MainActivity::class.java).setAction(Intent.ACTION_VIEW).putExtra(Reminders.EXTRA_SCREEN, id))
                .build()
        }
        runCatching { ShortcutManagerCompat.setDynamicShortcuts(this, shortcuts) }
    }
}
