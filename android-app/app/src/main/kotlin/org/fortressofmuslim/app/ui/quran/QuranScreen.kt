package org.fortressofmuslim.app.ui.quran

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle
import org.fortressofmuslim.core.Search
import org.fortressofmuslim.core.SurahInfo

@Composable
fun QuranScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var query by rememberSaveable { mutableStateOf("") }
    val surahs = app.content.quranIndex.surahs

    Column(Modifier.fillMaxSize()) {
        AppBar("Quran", subtitle = "114 surahs · 6,236 ayahs")
        PrimaryTabRow(selectedTabIndex = tab) {
            listOf("Surahs", "Juz", "Favourites").forEachIndexed { i, label ->
                Tab(selected = tab == i, onClick = { tab = i }, text = { Text(label) })
            }
        }
        when (tab) {
            0 -> {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    leadingIcon = { Icon(Icons.Filled.Search, null) },
                    placeholder = { Text("Search by name or number") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                )
                val list = remember(query) { if (query.isBlank()) surahs else Search.surahs(surahs, query) }
                LazyColumn(Modifier.fillMaxSize()) {
                    s.lastReadSurah?.takeIf { query.isBlank() }?.let { last ->
                        item {
                            Card(onClick = { nav.navigate(Routes.surah(last, s.lastReadAyah)) }, modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
                                Column(Modifier.padding(16.dp)) {
                                    Text("Continue reading", style = MaterialTheme.typography.labelLarge)
                                    Text("${app.content.surahInfo(last)?.nameSimple} · Ayah ${s.lastReadAyah}", style = MaterialTheme.typography.titleMedium)
                                }
                            }
                        }
                    }
                    items(list, key = { it.number }) { info ->
                        SurahRow(info, info.number in s.favouriteSurahs) { nav.navigate(Routes.surah(info.number)) }
                        HorizontalDivider()
                    }
                }
            }
            1 -> LazyColumn(Modifier.fillMaxSize()) {
                items(app.content.juz, key = { it.number }) { juz ->
                    val first = app.content.surahInfo(juz.start.surah)
                    Row(
                        Modifier.fillMaxWidth().clickable { nav.navigate(Routes.surah(juz.start.surah, juz.start.ayah)) }.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Juz ${juz.number}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.width(80.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Starts at ${first?.nameSimple} ${juz.start.surah}:${juz.start.ayah}", style = MaterialTheme.typography.bodyMedium)
                            Text("${juz.ayahCount} ayahs · ${juz.surahs.size} surahs", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    HorizontalDivider()
                }
            }
            else -> LazyColumn(Modifier.fillMaxSize()) {
                val favSurahs = surahs.filter { it.number in s.favouriteSurahs }
                val favAyahs = s.favouriteAyahs.mapNotNull { key ->
                    val (a, b) = key.split(":").mapNotNull { it.toIntOrNull() }.takeIf { it.size == 2 } ?: return@mapNotNull null
                    a to b
                }.sortedWith(compareBy({ it.first }, { it.second }))
                if (favSurahs.isEmpty() && favAyahs.isEmpty()) item {
                    Text("Tap the heart on a surah or an ayah to keep it here.", modifier = Modifier.padding(24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                items(favSurahs, key = { "s${it.number}" }) { info ->
                    SurahRow(info, true) { nav.navigate(Routes.surah(info.number)) }
                    HorizontalDivider()
                }
                items(favAyahs, key = { "a${it.first}:${it.second}" }) { (surah, ayah) ->
                    val text = remember(surah, ayah) { app.content.surah(surah).ayahs.getOrNull(ayah - 1)?.en.orEmpty() }
                    Column(Modifier.fillMaxWidth().clickable { nav.navigate(Routes.surah(surah, ayah)) }.padding(16.dp)) {
                        Text("${app.content.surahInfo(surah)?.nameSimple} $surah:$ayah", style = MaterialTheme.typography.labelLarge)
                        Text(text, style = MaterialTheme.typography.bodyMedium, maxLines = 2)
                    }
                    HorizontalDivider()
                }
            }
        }
    }
}

@Composable
private fun SurahRow(info: SurahInfo, favourite: Boolean, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("${info.number}", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary, modifier = Modifier.width(40.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(info.nameSimple, style = MaterialTheme.typography.bodyLarge)
                if (favourite) Icon(Icons.Filled.Favorite, "Favourite", tint = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(start = 6.dp).width(16.dp))
            }
            Text("${info.nameEnglish} · ${info.ayahCount} ayahs · ${info.revelationPlace.replaceFirstChar { it.uppercase() }}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Text(info.nameArabic, style = arabicStyle(20.sp))
    }
}
