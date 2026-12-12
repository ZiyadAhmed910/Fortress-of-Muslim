package org.fortressofmuslim.app.ui.more

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LibraryBooks
import androidx.compose.material.icons.filled.QuestionAnswer
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.foundation.clickable
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.ui.components.AppBar

@Composable
fun MoreScreen(nav: NavHostController) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        AppBar("More")
        Entry("Hadith", "Browse and search the hadith collections (online)", Icons.Filled.LibraryBooks) { nav.navigate("hadith") }
        Entry("Ask", "Questions answered from the published sources (online)", Icons.Filled.QuestionAnswer) { nav.navigate("ask") }
        Entry("Qibla", "Find the direction of the Kaaba", Icons.Filled.Explore) { nav.navigate("qibla") }
        Entry("Tasbih", "Count your dhikr", Icons.Filled.Fingerprint) { nav.navigate("tasbih") }
        Entry("Islamic calendar", "Hijri date and upcoming events", Icons.Filled.CalendarMonth) { nav.navigate("calendar") }
        Entry("Downloads", "Save recitations for offline listening", Icons.Filled.Download) { nav.navigate("downloads") }
        Entry("Settings", "Theme, text size, reciter and more", Icons.Filled.Settings) { nav.navigate("settings") }
        Entry("About", "Sources, credits and licences", Icons.Filled.Info) { nav.navigate("about") }
    }
}

@Composable
internal fun Entry(title: String, subtitle: String, icon: ImageVector, onClick: () -> Unit) {
    ListItem(
        headlineContent = { Text(title) },
        supportingContent = { Text(subtitle) },
        leadingContent = { Icon(icon, null) },
        modifier = Modifier.clickable(onClick = onClick),
    )
    HorizontalDivider()
}
