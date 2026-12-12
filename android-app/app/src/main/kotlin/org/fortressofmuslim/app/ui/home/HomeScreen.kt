package org.fortressofmuslim.app.ui.home

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.delay
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.data.minutesLabel
import org.fortressofmuslim.app.data.nextPrayer
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.openTab
import org.fortressofmuslim.core.Categories
import java.time.LocalDate

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    // Ticks once a minute so the countdown to the next prayer stays true.
    var tick by remember { mutableStateOf(0) }
    LaunchedEffect(Unit) { while (true) { delay(30_000); tick++ } }
    val next = remember(s, tick) { nextPrayer(s) }
    val hijri = remember(s, tick) { Hijri.of(LocalDate.now(), Hijri.adjustment(s).days) }

    LazyColumn(Modifier.fillMaxWidth(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Column {
                Text("Fortress of Muslim", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                Text(hijri.toString(), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        item {
            Card(
                onClick = { nav.openTab("prayer") },
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(Modifier.padding(16.dp)) {
                    if (next != null) {
                        Text("Next prayer", style = MaterialTheme.typography.labelLarge)
                        Text("${next.label} · ${next.time.format12()}", style = MaterialTheme.typography.headlineSmall)
                        Text(minutesLabel(next.minutesUntil), style = MaterialTheme.typography.bodyMedium)
                    } else {
                        Text("Prayer times", style = MaterialTheme.typography.titleMedium)
                        Text("Set your location to see today's times and the qibla.", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
        s.lastReadSurah?.let { surah ->
            item {
                val info = app.content.surahInfo(surah)
                Card(onClick = { nav.navigate(Routes.surah(surah, s.lastReadAyah)) }, modifier = Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.MenuBook, null)
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("Continue reading", style = MaterialTheme.typography.labelLarge)
                            Text("${info?.nameSimple ?: "Surah $surah"} · Ayah ${s.lastReadAyah}", style = MaterialTheme.typography.titleMedium)
                        }
                    }
                }
            }
        }
        item {
            Text("Duas", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(8.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Categories.categories.forEach { group ->
                    val count = app.content.duas.count { Categories.inCategory(it, group.key) }
                    AssistChip(onClick = { nav.navigate(Routes.duas(group.key)) }, label = { Text("${group.label} · $count") })
                }
                if (s.favouriteDuas.isNotEmpty()) {
                    AssistChip(
                        onClick = { nav.navigate(Routes.duas("favourites")) },
                        label = { Text("Favourites · ${s.favouriteDuas.size}") },
                        leadingIcon = { Icon(Icons.Filled.Favorite, null) },
                    )
                }
            }
        }
        item {
            Text("How are you feeling?", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(8.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Categories.moods.forEach { mood ->
                    AssistChip(onClick = { nav.navigate(Routes.duas("mood:${mood.key}")) }, label = { Text(mood.label) })
                }
            }
        }
        item {
            Text("Tools", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(8.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Tool("Quran", Icons.Filled.MenuBook, Modifier.weight(1f)) { nav.openTab("quran") }
                    Tool("Prayer times", Icons.Filled.Schedule, Modifier.weight(1f)) { nav.openTab("prayer") }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Tool("Qibla", Icons.Filled.Explore, Modifier.weight(1f)) { nav.navigate("qibla") }
                    Tool("Tasbih", Icons.Filled.Fingerprint, Modifier.weight(1f)) { nav.navigate("tasbih") }
                    Tool("Calendar", Icons.Filled.CalendarMonth, Modifier.weight(1f)) { nav.navigate("calendar") }
                }
            }
        }
    }
}

@Composable
private fun Tool(label: String, icon: ImageVector, modifier: Modifier, onClick: () -> Unit) {
    Card(modifier = modifier.clickable(onClick = onClick)) {
        Column(Modifier.fillMaxWidth().padding(vertical = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.height(6.dp))
            Text(label, style = MaterialTheme.typography.labelLarge)
        }
    }
}
