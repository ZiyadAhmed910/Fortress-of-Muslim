package org.fortressofmuslim.app.ui.more

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.core.QuranAudio

@Composable
fun AboutScreen(nav: NavHostController) {
    val context = LocalContext.current
    val version = runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull() ?: ""
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        AppBar("About", onBack = { nav.popBackStack() }, subtitle = "Version $version")
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Fortress of Muslim is an open-source collection of duas and the Quran that works offline. This Android app shares its content with fortressofmuslim.org.", style = MaterialTheme.typography.bodyLarge)
            Credit("Quran text", "Tanzil Project, under Creative Commons Attribution 3.0.")
            Credit("Tajweed markup", "Quran.com (Quran Foundation), used with attribution.")
            Credit("English translation", "Saheeh International. Copyright remains with the publisher.")
            Credit("Recitations", QuranAudio.reciters.joinToString(", ") { it.name } + ". Served from the Fortress of Muslim media host, with EveryAyah as a fallback.")
            Credit("Word by word", "Word audio and glosses from Quran.com.")
            Credit("Prayer times", "Calculated on your phone. Your location isn't sent anywhere.")
        }
    }
}

@Composable
private fun Credit(title: String, body: String) {
    Column {
        Text(title, style = MaterialTheme.typography.titleSmall)
        Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
