package org.fortressofmuslim.app.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoStories
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import kotlinx.coroutines.flow.MutableStateFlow
import org.fortressofmuslim.app.ui.duas.DuaListScreen
import org.fortressofmuslim.app.ui.duas.DuaReaderScreen
import org.fortressofmuslim.app.ui.home.HomeScreen
import org.fortressofmuslim.app.ui.more.AboutScreen
import org.fortressofmuslim.app.ui.online.AskScreen
import org.fortressofmuslim.app.ui.online.HadithDetailScreen
import org.fortressofmuslim.app.ui.online.HadithScreen
import org.fortressofmuslim.app.ui.more.CalendarScreen
import org.fortressofmuslim.app.ui.more.DownloadsScreen
import org.fortressofmuslim.app.ui.more.MoreScreen
import org.fortressofmuslim.app.ui.more.SettingsScreen
import org.fortressofmuslim.app.ui.more.TasbihScreen
import org.fortressofmuslim.app.ui.prayer.PrayerScreen
import org.fortressofmuslim.app.ui.prayer.QiblaScreen
import org.fortressofmuslim.app.ui.quran.QuranScreen
import org.fortressofmuslim.app.ui.quran.SurahScreen

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab("home", "Home", Icons.Filled.Home),
    Tab("duas", "Duas", Icons.Filled.AutoStories),
    Tab("quran", "Quran", Icons.Filled.MenuBook),
    Tab("prayer", "Prayer", Icons.Filled.Schedule),
    Tab("more", "More", Icons.Filled.Menu),
)

/** Navigation for the whole app. Routes double as deep-link targets from shortcuts and reminders. */
object Routes {
    fun duas(group: String = "all") = "duas?group=$group"
    fun dua(id: Int, group: String = "all") = "dua/$id?group=$group"
    fun surah(n: Int, ayah: Int = 0) = "surah/$n?ayah=$ayah"
}

fun NavHostController.openTab(route: String) = navigate(route) {
    popUpTo(graph.findStartDestination().id) { saveState = true }
    launchSingleTop = true
    restoreState = true
}

@Composable
fun AppRoot(pendingScreen: MutableStateFlow<String?>) {
    val nav = rememberNavController()
    val pending by pendingScreen.collectAsStateWithLifecycle()
    LaunchedEffect(pending) {
        val screen = pending ?: return@LaunchedEffect
        pendingScreen.value = null
        when {
            screen.startsWith("duas/") -> nav.navigate(Routes.duas(screen.removePrefix("duas/")))
            screen in listOf("prayer", "quran", "duas", "more", "home") -> nav.openTab(screen)
            screen in listOf("qibla", "tasbih", "calendar", "hadith", "ask") -> nav.navigate(screen)
        }
    }
    val settings = org.fortressofmuslim.app.FortressApp.instance.settings
    val s by settings.state.collectAsStateWithLifecycle()
    if (!s.onboarded) {
        Onboarding { openPrayer ->
            settings.setOnboarded()
            if (openPrayer) pendingScreen.value = "prayer"
        }
        return
    }
    val backStack by nav.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route

    Scaffold(
        bottomBar = {
            Column {
                MiniPlayer(onOpen = { key ->
                    when (key) {
                        is org.fortressofmuslim.app.playback.MediaKey.Ayah -> nav.navigate(Routes.surah(key.surah, key.ayah))
                        is org.fortressofmuslim.app.playback.MediaKey.DuaPart -> Unit
                    }
                })
                NavigationBar {
                    tabs.forEach { tab ->
                        val selected = currentRoute?.substringBefore('?') == tab.route
                        NavigationBarItem(
                            selected = selected,
                            onClick = { nav.openTab(tab.route) },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        NavHost(nav, startDestination = "home", modifier = Modifier.padding(padding)) {
            composable("home") { HomeScreen(nav) }
            composable(
                "duas?group={group}",
                arguments = listOf(navArgument("group") { type = NavType.StringType; defaultValue = "all" }),
            ) { entry -> DuaListScreen(nav, entry.arguments?.getString("group") ?: "all") }
            composable(
                "dua/{id}?group={group}",
                arguments = listOf(
                    navArgument("id") { type = NavType.IntType },
                    navArgument("group") { type = NavType.StringType; defaultValue = "all" },
                ),
            ) { entry -> DuaReaderScreen(nav, entry.arguments!!.getInt("id"), entry.arguments?.getString("group") ?: "all") }
            composable("quran") { QuranScreen(nav) }
            composable(
                "surah/{n}?ayah={ayah}",
                arguments = listOf(navArgument("n") { type = NavType.IntType }, navArgument("ayah") { type = NavType.IntType; defaultValue = 0 }),
            ) { entry -> SurahScreen(nav, entry.arguments!!.getInt("n"), entry.arguments!!.getInt("ayah")) }
            composable("prayer") { PrayerScreen(nav) }
            composable("qibla") { QiblaScreen(nav) }
            composable("more") { MoreScreen(nav) }
            composable("calendar") { CalendarScreen(nav) }
            composable("tasbih") { TasbihScreen(nav) }
            composable("settings") { SettingsScreen(nav) }
            composable("downloads") { DownloadsScreen(nav) }
            composable("about") { AboutScreen(nav) }
            composable("hadith") { HadithScreen(nav) }
            composable("hadith/{id}") { entry -> HadithDetailScreen(nav, entry.arguments?.getString("id").orEmpty()) }
            composable("ask") { AskScreen(nav) }
        }
    }
}
