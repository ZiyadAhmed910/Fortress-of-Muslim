package org.fortressofmuslim.app

import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.view.View
import android.view.ViewTreeObserver
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.flow.MutableStateFlow
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.store.PlayStore
import org.fortressofmuslim.app.store.UpdateReadyBar
import org.fortressofmuslim.app.ui.AppRoot
import org.fortressofmuslim.app.ui.Intro
import org.fortressofmuslim.app.ui.theme.FortressTheme

private const val SPLASH_HOLD_MS = 750L

class MainActivity : ComponentActivity() {
    /** A screen to open, from a shortcut or a reminder: "prayer", "qibla", "duas/morning", … */
    private val pendingScreen = MutableStateFlow<String?>(null)
    private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        val started = SystemClock.uptimeMillis()
        // The manifest starts on the splash theme; the app itself draws on the usual one.
        setTheme(R.style.Theme_Fortress)
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = application as FortressApp
        pendingScreen.value = screenFrom(intent)
        // The intro plays on a fresh launch from the icon only: not on a rotation, not when a reminder
        // or shortcut opens a screen, and not when motion is turned off, in the system or the app.
        val intro = savedInstanceState == null && pendingScreen.value == null && motionAllowed(app)
        if (intro) holdSplashFor(started)
        publishShortcuts()
        app.player.connect()
        setContent {
            val settings by app.settings.state.collectAsStateWithLifecycle()
            var showIntro by rememberSaveable { mutableStateOf(intro) }
            FortressTheme(settings.theme) {
                Box(Modifier.fillMaxSize()) {
                    AppRoot(pendingScreen = pendingScreen)
                    val updateReady by PlayStore.updateReady.collectAsStateWithLifecycle()
                    if (updateReady && !showIntro) UpdateReadyBar(Modifier.align(Alignment.BottomCenter))
                    if (showIntro) Intro(onDone = { showIntro = false })
                }
            }
        }
    }

    private fun motionAllowed(app: FortressApp): Boolean {
        val scale = Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
        return scale > 0f && app.settings.current.artMotion != "still"
    }

    /**
     * Android 12 and later: lets the splash screen's logo animation finish before the first frame
     * (the system would otherwise cut it short as soon as the app can draw), then removes the splash
     * at once, since the intro starts on the very same picture.
     */
    private fun holdSplashFor(started: Long) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return
        val content = findViewById<View>(android.R.id.content)
        content.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            override fun onPreDraw(): Boolean {
                if (SystemClock.uptimeMillis() - started < SPLASH_HOLD_MS) { content.postInvalidateOnAnimation(); return false }
                content.viewTreeObserver.removeOnPreDrawListener(this)
                return true
            }
        })
        splashScreen.setOnExitAnimationListener { it.remove() }
    }

    override fun onResume() {
        super.onResume()
        // Google Play's update and review flows; both do nothing outside a Play install.
        PlayStore.checkForUpdate(this, updateLauncher)
        window.decorView.postDelayed({ if (!isFinishing) PlayStore.maybeAskForReview(this) }, 4_000)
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
