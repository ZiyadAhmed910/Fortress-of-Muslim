package org.fortressofmuslim.app.ui

import org.fortressofmuslim.app.ui.web.webPageBackground
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import kotlinx.coroutines.flow.first
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import kotlinx.coroutines.flow.MutableStateFlow
import org.fortressofmuslim.app.ui.duas.DuaListScreen
import org.fortressofmuslim.app.ui.duas.DuaReaderScreen
import org.fortressofmuslim.app.ui.home.HomeScreen
import org.fortressofmuslim.app.ui.online.AskScreen
import org.fortressofmuslim.app.ui.quran.QuranPlayer
import org.fortressofmuslim.app.ui.more.SettingsOverlay
import org.fortressofmuslim.app.ui.online.HadithDetailScreen
import org.fortressofmuslim.app.ui.online.HadithScreen
import org.fortressofmuslim.app.ui.more.CalendarScreen
import org.fortressofmuslim.app.ui.more.SettingsScreen
import org.fortressofmuslim.app.ui.more.TasbihScreen
import org.fortressofmuslim.app.ui.prayer.PrayerScreen
import org.fortressofmuslim.app.ui.prayer.QiblaScreen
import org.fortressofmuslim.app.ui.quran.QuranScreen
import org.fortressofmuslim.app.ui.quran.SurahScreen

/** Navigation for the whole app. Routes double as deep-link targets from shortcuts and reminders. */
object Routes {
    fun duas(group: String = "all") = "duas?group=$group"
    fun dua(id: Int, group: String = "all", part: Int = 0) = "dua/$id?group=$group&part=$part"
    fun surah(n: Int, ayah: Int = 0) = "surah/$n?ayah=$ayah"
}

/**
 * Switches to a top-level page with home under it, as the website's own links do.
 * It keeps no saved tab state: saving and restoring the home tab's stack brought the page you
 * had just left back (Evening, then Back, landed on Evening again) and left buttons doing nothing.
 */
fun NavHostController.openTab(route: String) {
    if (route == "home") {
        if (!popBackStack("home", inclusive = false)) navigate("home") { popUpTo(graph.findStartDestination().id) { inclusive = true } }
        return
    }
    navigate(route) {
        popUpTo("home")
        launchSingleTop = true
    }
}

@Composable
fun AppRoot(pendingScreen: MutableStateFlow<String?>) {
    val nav = rememberNavController()
    val pending by pendingScreen.collectAsStateWithLifecycle()
    val settings = org.fortressofmuslim.app.FortressApp.instance.settings
    val s by settings.state.collectAsStateWithLifecycle()
    LaunchedEffect(pending) {
        val screen = pending ?: return@LaunchedEffect
        pendingScreen.value = null
        // On a cold start the first frame has not set the navigation graph yet.
        nav.currentBackStackEntryFlow.first()
        when {
            // Any route, for the screenshot test that renders each screen.
            screen == "route:settings" -> org.fortressofmuslim.app.ui.more.SettingsSheet.open = true
            screen.startsWith("route:") -> nav.navigate(screen.removePrefix("route:"))
            screen.startsWith("duas/") -> nav.navigate(Routes.duas(screen.removePrefix("duas/")))
            // From the widgets and Sunnah reminders: "dua/12/sleep", "surah/67/1", "play/67/1".
            screen.startsWith("dua/") -> screen.split("/").let { p ->
                p.getOrNull(1)?.toIntOrNull()?.let { nav.navigate(Routes.dua(it, p.getOrNull(2) ?: "all")) }
            }
            screen.startsWith("surah/") || screen.startsWith("play/") -> screen.split("/").let { p ->
                val n = p.getOrNull(1)?.toIntOrNull()?.takeIf { it in 1..114 } ?: return@let
                val ayah = p.getOrNull(2)?.toIntOrNull() ?: 0
                nav.navigate(Routes.surah(n, if (ayah > 1) ayah else 0))
                if (p[0] == "play") org.fortressofmuslim.app.FortressApp.instance.player.playSurahLater(n, ayah.coerceAtLeast(1))
            }
            screen in listOf("prayer", "quran", "duas", "home") -> nav.openTab(screen)
            screen in listOf("qibla", "tasbih", "calendar", "hadith", "ask") -> nav.openTab(screen)
        }
    }
    // Opening the app while a surah plays (started from the widget, the lock screen or Android Auto)
    // goes to that surah at the verse being recited, rather than the home page with the player over it.
    var starts by androidx.compose.runtime.remember { androidx.compose.runtime.mutableIntStateOf(0) }
    androidx.lifecycle.compose.LifecycleStartEffect(Unit) { starts++; onStopOrDispose { } }
    LaunchedEffect(starts) {
        if (starts == 0 || pendingScreen.value != null) return@LaunchedEffect
        nav.currentBackStackEntryFlow.first()
        val player = org.fortressofmuslim.app.FortressApp.instance.player
        // The player connects as the app starts; give it a moment to say what is loaded.
        val now = kotlinx.coroutines.withTimeoutOrNull(2_000) { player.state.first { it.key != null } } ?: return@LaunchedEffect
        val key = now.key as? org.fortressofmuslim.app.playback.MediaKey.Ayah ?: return@LaunchedEffect
        if (pendingScreen.value != null || nav.currentBackStackEntry?.destination?.route != "home") return@LaunchedEffect
        android.util.Log.i("FortressApp", "opening the playing surah ${key.surah}:${key.ayah}")
        nav.navigate(Routes.surah(key.surah, if (key.ayah > 1) key.ayah else 0))
    }
    val pwa = org.fortressofmuslim.app.ui.theme.LocalPwa.current
    androidx.compose.runtime.CompositionLocalProvider(org.fortressofmuslim.app.ui.components.LocalNav provides nav) {
    Scaffold(
        modifier = Modifier.webPageBackground(),
        containerColor = androidx.compose.ui.graphics.Color.Transparent,
    ) { padding ->
      androidx.compose.foundation.layout.Box(Modifier.padding(padding)) {
        NavHost(nav, startDestination = "home") {
            composable("home") { HomeScreen(nav) }
            composable(
                "duas?group={group}",
                arguments = listOf(navArgument("group") { type = NavType.StringType; defaultValue = "all" }),
            ) { entry -> DuaListScreen(nav, entry.arguments?.getString("group") ?: "all") }
            composable(
                "dua/{id}?group={group}&part={part}",
                arguments = listOf(
                    navArgument("id") { type = NavType.IntType },
                    navArgument("group") { type = NavType.StringType; defaultValue = "all" },
                    navArgument("part") { type = NavType.IntType; defaultValue = 0 },
                ),
            ) { entry -> DuaReaderScreen(nav, entry.arguments!!.getInt("id"), entry.arguments?.getString("group") ?: "all", entry.arguments!!.getInt("part")) }
            composable("quran") { QuranScreen(nav) }
            composable(
                "surah/{n}?ayah={ayah}",
                arguments = listOf(navArgument("n") { type = NavType.IntType }, navArgument("ayah") { type = NavType.IntType; defaultValue = 0 }),
            ) { entry -> SurahScreen(nav, entry.arguments!!.getInt("n"), entry.arguments!!.getInt("ayah")) }
            composable("prayer") { PrayerScreen(nav) }
            composable("qibla") { QiblaScreen(nav) }
            composable("calendar") { CalendarScreen(nav) }
            composable("tasbih") { TasbihScreen(nav) }
            composable("settings") { SettingsScreen(nav) }
            composable("hadith") { HadithScreen(nav) }
            composable("hadith/{id}") { entry -> HadithDetailScreen(nav, entry.arguments?.getString("id").orEmpty()) }
            composable("ask") { AskScreen(nav) }
        }
        // The website's recitation player floats over every page while the Quran plays.
        QuranPlayer()
        SettingsOverlay(nav)
        // The website's first-run tour: a small card over the app, shown once (and again from Settings).
        if (!s.onboarded) Onboarding(
            onOpen = { nav.openTab(it) },
            onSettings = { org.fortressofmuslim.app.ui.more.SettingsSheet.open = true },
            onDone = { settings.setOnboarded() },
        )
      }
    }
    }
}
