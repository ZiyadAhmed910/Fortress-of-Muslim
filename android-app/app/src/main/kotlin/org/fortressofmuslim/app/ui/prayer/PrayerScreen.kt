package org.fortressofmuslim.app.ui.prayer

import androidx.compose.foundation.layout.Box
import org.fortressofmuslim.app.ui.components.WorshipNav
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Locate
import org.fortressofmuslim.app.data.Place
import org.fortressofmuslim.app.data.minutesLabel
import org.fortressofmuslim.app.data.nextPrayer
import org.fortressofmuslim.app.data.todayTimes
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.SectionTitle
import org.fortressofmuslim.app.ui.components.SwitchRow
import org.fortressofmuslim.app.ui.more.ChoiceRow
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun PrayerScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s by app.settings.state.collectAsStateWithLifecycle()
    var tick by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) { while (true) { delay(30_000); tick++ } }
    val times = remember(s, tick) { todayTimes(s) }
    val next = remember(s, tick) { nextPrayer(s) }
    var locating by remember { mutableStateOf(false) }
    var locateError by remember { mutableStateOf<String?>(null) }

    fun reschedule() = scope.launch { delay(250); Reminders.schedule(context) }

    fun locate() = scope.launch {
        locating = true; locateError = null
        val fix = Locate.current(context)
        locating = false
        if (fix == null) locateError = "Couldn't get a location. Check that location is on, then try again."
        else { app.settings.setPlace(Place(fix.latitude, fix.longitude)); reschedule() }
    }

    val locationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) locate() else locateError = "Location permission was not given."
    }
    val notificationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        scope.launch { app.settings.setRemindersEnabled(granted); reschedule() }
    }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = FloatingNavClearance)) {
            item {
                AppBar("Prayer times", subtitle = LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE d MMMM", Locale.getDefault())))
                ModeSwitch("prayer")
            }
            if (times == null) {
                item {
                    Card(Modifier.fillMaxWidth().padding(16.dp)) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Prayer times are worked out on your phone from your location. It isn't sent anywhere.", style = MaterialTheme.typography.bodyMedium)
                            Button(onClick = {
                                locationPermission.launch(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION))
                            }, enabled = !locating) {
                                Icon(Icons.Filled.MyLocation, null); Text("  Use my location")
                            }
                            if (locating) CircularProgressIndicator()
                            locateError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                        }
                    }
                }
            } else {
                item {
                    next?.let {
                        Card(Modifier.fillMaxWidth().padding(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                            Column(Modifier.padding(16.dp)) {
                                Text(if (it.isTomorrow) "Next prayer, tomorrow" else "Next prayer", style = MaterialTheme.typography.labelLarge)
                                Text("${it.label} · ${it.time.format12()}", style = MaterialTheme.typography.headlineSmall)
                                Text(minutesLabel(it.minutesUntil), style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
                item {
                    Column(Modifier.padding(horizontal = 16.dp)) {
                        times.list().forEach { (key, label, time) ->
                            val isNext = next?.key == key && next?.isTomorrow == false
                            Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(label, style = MaterialTheme.typography.titleMedium, fontWeight = if (isNext) FontWeight.Bold else null, modifier = Modifier.weight(1f))
                                if (key in times.estimated) Text("estimated  ", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(time?.format12() ?: "—", style = MaterialTheme.typography.titleMedium, fontWeight = if (isNext) FontWeight.Bold else null)
                            }
                            HorizontalDivider()
                        }
                        if (times.estimated.isNotEmpty()) {
                            Text(
                                "Some times are estimated because the sun doesn't reach the needed angle here today.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(top = 8.dp),
                            )
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 8.dp)) {
                            val p = s.place!!
                            Text("%.3f, %.3f".format(p.latitude, p.longitude), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
                            TextButton(onClick = { locationPermission.launch(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION)) }, enabled = !locating) {
                                Text(if (locating) "Locating…" else "Update location")
                            }
                        }
                        locateError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    }
                }
            }

            item { SectionTitle("Reminders", Modifier.padding(top = 8.dp)) }
            item {
                SwitchRow("Prayer and adhkar reminders", s.remindersEnabled, { on ->
                    if (on && Build.VERSION.SDK_INT >= 33) notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
                    else scope.launch { app.settings.setRemindersEnabled(on); reschedule() }
                }, subtitle = if (s.place == null) "Set your location first" else null)
            }
            if (s.remindersEnabled) {
                Reminders.prayerKinds.forEach { (key, label) ->
                    item(key) { SwitchRow(label, key in s.prayerReminders, { on -> scope.launch { app.settings.setPrayerReminder(key, on); reschedule() } }) }
                }
                item { SwitchRow("Morning adhkar", s.morningAdhkar, { on -> scope.launch { app.settings.setMorningAdhkar(on); reschedule() } }, subtitle = "15 minutes after Fajr") }
                item { SwitchRow("Evening adhkar", s.eveningAdhkar, { on -> scope.launch { app.settings.setEveningAdhkar(on); reschedule() } }, subtitle = "15 minutes after Asr") }
                if (!Reminders.canUseExactAlarms(context) && Build.VERSION.SDK_INT >= 31) item {
                    Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                        Text("Reminders may arrive a few minutes late until you allow exact alarms.", style = MaterialTheme.typography.bodySmall)
                        OutlinedButton(onClick = {
                            context.startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}")))
                        }) { Text("Allow exact alarms") }
                    }
                }
            }

            item { SectionTitle("Calculation", Modifier.padding(top = 8.dp)) }
            item {
                ChoiceRow("Method", PrayerTimes.methods.map { it.key to it.label }, s.method) { app.settings.setMethod(it); reschedule() }
                ChoiceRow("Asr", PrayerTimes.asrMethods.map { it.key to it.label }, s.asr) { app.settings.setAsr(it); reschedule() }
                ChoiceRow("High latitudes", PrayerTimes.highLatitudeRules, s.highLatitude) { app.settings.setHighLatitude(it); reschedule() }
            }
        }
        WorshipNav("prayer", Modifier.align(Alignment.BottomCenter))
    }
}
