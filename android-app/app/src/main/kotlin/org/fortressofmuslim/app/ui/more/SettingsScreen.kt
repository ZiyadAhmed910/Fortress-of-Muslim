package org.fortressofmuslim.app.ui.more

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Info
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.SectionTitle
import org.fortressofmuslim.app.ui.components.SwitchRow
import org.fortressofmuslim.app.ui.components.arabicStyle
import kotlinx.coroutines.launch
import androidx.compose.runtime.setValue
import org.fortressofmuslim.core.Backup
import org.fortressofmuslim.core.HijriRegions
import org.fortressofmuslim.core.QuranAudio

@Composable
fun SettingsScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    var importMessage by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf<String?>(null) }
    val importLauncher = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            importMessage = try {
                val text = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                    context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }.orEmpty()
                }
                val backup = Backup.parse(text)
                val matched = app.settings.importBackup(backup, app.content.duas.associate { it.uid to it.id })
                kotlinx.coroutines.delay(250)
                org.fortressofmuslim.app.reminders.Reminders.schedule(context)
                Backup.summary(backup, matched)
            } catch (e: Exception) {
                e.message ?: "The backup file could not be read."
            }
        }
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        AppBar("Settings", onBack = { nav.popBackStack() }, showSettings = false)
        Entry("Downloads", "Save recitations for offline listening", Icons.Filled.Download) { nav.navigate("downloads") }
        Entry("About", "Sources, credits and licences", Icons.Filled.Info) { nav.navigate("about") }

        SectionTitle("Appearance")
        ChoiceRow("Theme", listOf("system" to "Follow the phone", "light" to "Light", "dark" to "Dark", "dynamic" to "Wallpaper colours"), s.theme) { app.settings.setTheme(it) }
        Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
            Text("Arabic text size: ${s.arabicSize.toInt()}", style = MaterialTheme.typography.bodyLarge)
            Slider(value = s.arabicSize, onValueChange = { app.settings.setArabicSize(it) }, valueRange = 18f..48f, steps = 14)
            Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", style = arabicStyle(s.arabicSize.sp), modifier = Modifier.fillMaxWidth())
        }

        SectionTitle("Duas")
        SwitchRow("Transliteration", s.showTransliteration, { app.settings.setShowTransliteration(it) })
        SwitchRow("Translation", s.showTranslation, { app.settings.setShowTranslation(it) })

        SectionTitle("Quran")
        SwitchRow("Tajweed colours", s.tajweed, { app.settings.setTajweed(it) })
        SwitchRow("Translation", s.quranTranslation, { app.settings.setQuranTranslation(it) })
        SwitchRow("Word by word", s.wordByWord, { app.settings.setWordByWord(it) }, subtitle = "Tap a word to hear it")
        SwitchRow("Follow the recitation", s.autoScroll, { app.settings.setAutoScroll(it) })
        ChoiceRow("Reciter", QuranAudio.reciters.map { it.id to it.name }, s.reciter) { app.settings.setReciter(it) }
        ChoiceRow("Repeat", listOf("off" to "No repeat", "ayah" to "Repeat each ayah", "surah" to "Repeat the surah"), s.repeat) {
            app.settings.setRepeat(it); app.player.refreshRepeatLater()
        }

        SectionTitle("Hijri calendar")
        val auto = Hijri.adjustment(s.copy(hijriAdjust = null))
        val autoLabel = "Automatic (" + (auto.regionName?.let { "${signed(auto.days)} for $it" } ?: "Umm al-Qura") + ")"
        ChoiceRow(
            "Date adjustment",
            listOf("auto" to autoLabel) + HijriRegions.adjustChoices.map { it.toString() to signed(it) },
            s.hijriAdjust?.toString() ?: "auto",
        ) { app.settings.setHijriAdjust(it.toIntOrNull()) }
        SectionTitle("Backup")
        Column(Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
            Text("Bring in favourites, saved ayahs, your reading place and settings from a backup exported on fortressofmuslim.org.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            androidx.compose.material3.OutlinedButton(onClick = { importLauncher.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) }, modifier = Modifier.padding(top = 8.dp)) { Text("Import a website backup") }
            importMessage?.let { Text(it, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 8.dp)) }
        }

        Text(
            "Prayer time settings and reminders are on the Prayer screen.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(16.dp),
        )
    }
}
