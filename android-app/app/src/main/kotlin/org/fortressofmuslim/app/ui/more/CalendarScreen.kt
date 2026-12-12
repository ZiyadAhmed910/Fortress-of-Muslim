package org.fortressofmuslim.app.ui.more

import androidx.compose.foundation.layout.Box
import org.fortressofmuslim.app.ui.components.WorshipNav
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Hijri
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.core.HijriRegions
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun CalendarScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val adjustment = remember(s) { Hijri.adjustment(s) }
    val today = LocalDate.now()
    val hijri = remember(adjustment) { Hijri.of(today, adjustment.days) }
    val events = remember(adjustment) { Hijri.upcoming(app.content.hijriEvents, today, adjustment.days) }
    val dateFormat = DateTimeFormatter.ofPattern("EEE d MMM yyyy", Locale.getDefault())

    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = FloatingNavClearance)) {
            item { AppBar("Islamic calendar"); ModeSwitch("prayer") }
            item {
                Card(Modifier.fillMaxWidth().padding(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                    Column(Modifier.padding(16.dp)) {
                        Text(hijri.toString(), style = MaterialTheme.typography.headlineSmall)
                        Text(today.format(dateFormat), style = MaterialTheme.typography.bodyMedium)
                        val note = when (adjustment.source) {
                            "manual" -> "Adjusted by ${signed(adjustment.days)} in Settings"
                            "region" -> "Umm al-Qura, ${signed(adjustment.days)} for ${adjustment.regionName}"
                            else -> "Umm al-Qura calendar"
                        }
                        Text(note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            item {
                Text("Upcoming", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp))
            }
            items(events, key = { it.event.key }) { e ->
                Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(e.event.name, style = MaterialTheme.typography.bodyLarge)
                        Text("${e.event.day} ${HijriRegions.months[e.event.month - 1]} · ${e.date.format(dateFormat)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(Hijri.countdown(e.daysUntil), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                }
                HorizontalDivider()
            }
            item {
                Text(
                    "Dates are calculated and can differ by a day from moon sightings where you live. You can shift them in Settings.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(16.dp),
                )
            }
        }
        WorshipNav("calendar", Modifier.align(Alignment.BottomCenter))
    }
}

fun signed(days: Int): String = when {
    days > 0 -> "+$days day" + if (days > 1) "s" else ""
    days < 0 -> "$days day" + if (days < -1) "s" else ""
    else -> "0 days"
}
