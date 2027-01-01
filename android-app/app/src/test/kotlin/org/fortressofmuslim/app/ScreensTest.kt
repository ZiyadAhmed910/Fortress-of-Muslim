package org.fortressofmuslim.app

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.flow.MutableStateFlow
import org.fortressofmuslim.app.data.Place
import org.fortressofmuslim.app.ui.AppRoot
import org.fortressofmuslim.app.ui.theme.FortressTheme
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/**
 * Renders each screen at a phone's size, in dark and light, so the app can be compared with the
 * website's own screenshots (tools/screens/pwa-screens.mjs) screen by screen. Only runs when
 * SCREENSHOTS is set, from .github/workflows/android-screens.yml.
 */
@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w412dp-h915dp-xhdpi")
class ScreensTest(private val name: String, private val route: String, private val theme: String) {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun capture() {
        val out = System.getenv("SCREENSHOTS")?.takeIf { it.isNotBlank() } ?: return
        val app = ApplicationProvider.getApplicationContext<FortressApp>()
        // Robolectric runs no startup providers, so WorkManager (downloads) is set up by hand.
        runCatching { androidx.work.WorkManager.initialize(app, androidx.work.Configuration.Builder().build()) }
        // The website's screenshots are taken on Mecca time, which the saved location is.
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("Asia/Riyadh"))
        kotlinx.coroutines.runBlocking {
            app.settings.editNow { it[androidx.datastore.preferences.core.booleanPreferencesKey("onboarded")] = true }
        }
        kotlinx.coroutines.runBlocking { app.settings.setPlace(Place(21.4225, 39.8262)) }
        Thread.sleep(400)
        val pending = MutableStateFlow<String?>(route.takeIf { it.isNotEmpty() }?.let { "route:$it" })
        compose.mainClock.autoAdvance = false
        compose.setContent { FortressTheme(theme) { AppRoot(pending) } }
        repeat(6) { Thread.sleep(400); compose.mainClock.advanceTimeBy(500); compose.waitForIdle() }
        // Draw the window ourselves: captureToImage waits for a frame, which never comes on a paused clock.
        val view = compose.activity.window.decorView
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        compose.runOnUiThread { view.draw(Canvas(bitmap)) }
        File(out).mkdirs()
        File(out, "$name-$theme.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    companion object {
        @JvmStatic
        @ParameterizedRobolectricTestRunner.Parameters(name = "{0}-{2}")
        fun scenes(): List<Array<String>> = listOf(
            "01-home" to "",
            "02-duas-all" to "duas?group=all",
            "03-duas-morning" to "duas?group=morning",
            "04-duas-moods" to "duas?group=moods",
            "05-duas-favourites" to "duas?group=favourites",
            "06-dua-reader" to "dua/1?group=all",
            "07-dua-reader-2" to "dua/2?group=all",
            "08-quran" to "quran",
            "10-surah-fatiha" to "surah/1?ayah=0",
            "11-surah-baqarah" to "surah/2?ayah=0",
            "12-hadith" to "hadith",
            "13-ask" to "ask",
            "14-prayer" to "prayer",
            "15-qibla" to "qibla",
            "16-tasbih" to "tasbih",
            "17-calendar" to "calendar",
            "19-dua-friday-prophet" to "dua/107?group=all",
            "20-dua-istikhara" to "dua/26?group=all",
            "21-dua-before-sleep" to "dua/28?group=all",
            "22-dua-guidance" to "dua/131?group=all",
            "23-dua-evening" to "dua/27?group=all&part=4",
            "24-dua-recite-surahs" to "dua/28?group=all&part=11",
            // Last: the settings sheet stays open for whatever is drawn after it.
            "18-settings" to "settings",
        ).flatMap { (n, r) -> listOf(arrayOf(n, r, "dark"), arrayOf(n, r, "light")) }
    }
}
