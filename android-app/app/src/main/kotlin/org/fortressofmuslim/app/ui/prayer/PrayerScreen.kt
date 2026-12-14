package org.fortressofmuslim.app.ui.prayer

import android.Manifest
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Locate
import org.fortressofmuslim.app.data.Place
import org.fortressofmuslim.app.data.nextPrayer
import org.fortressofmuslim.app.data.todayTimes
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.ui.quran.SmallAction
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.TextButton
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WebTextStyle
import org.fortressofmuslim.app.ui.web.WorshipPageBottom
import org.fortressofmuslim.app.ui.web.WorshipSubnav
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.dashedBox
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.core.ClockTime
import org.fortressofmuslim.core.PrayerTimes
import java.time.LocalDateTime
import kotlin.math.abs

private val CardInk = Color(0xFFF8F4E9)
private val CardShadow = Shadow(Color(0x59020812), Offset(0f, 2f), 16f)
private const val Tabular = "tnum"

/** The website's Prayer Times page: the sky card, the location line, and today's times. */
@Composable
fun PrayerScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s by app.settings.state.collectAsStateWithLifecycle()
    var tick by remember { mutableIntStateOf(0) }
    // The website's countdown ticks every 30 seconds and redraws the sky with it.
    LaunchedEffect(Unit) { while (true) { delay(30_000); tick++ } }
    val times = remember(s, tick) { todayTimes(s) }
    val next = remember(s, tick) { nextPrayer(s) }
    val now = remember(tick) { LocalDateTime.now() }
    fun reschedule() = scope.launch { delay(250); Reminders.schedule(context) }

    val place = s.place
    WebLazyPage(
        Bar("Prayer Times", "Prayer times for where you are - works offline"),
        bottom = WorshipPageBottom,
        overlay = { WorshipSubnav("prayer", nav) },
    ) {
        item(key = "mode") { ModeSwitch("worship") }
        item(key = "home") {
            Column(Modifier.widthIn(max = 960.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(1.rd)) {
                NextCard(place, next?.let { if (it.isTomorrow) "${it.label} (tomorrow)" else it.label }, next?.time, next?.minutesUntil, now)
                LocationSection(place) { reschedule() }
                if (place != null && !s.remindersEnabled && !s.reminderOfferDone) ReminderOffer()
                if (times != null) {
                    Column(verticalArrangement = Arrangement.spacedBy(0.4.rd)) {
                        times.list().forEach { (key, label, time) ->
                            PrayerRow(label, time, estimated = key in times.estimated, sunrise = key == "sunrise", active = next?.key == key)
                        }
                    }
                    EstimatedNote(times.list(), times.estimated, times.highLatitudeRule)
                }
            }
        }
    }
}

/**
 * Android only: once a location is set, offer once to switch prayer reminders on, since they
 * start off (as on the website). Turning them on asks for notifications, then for on-time alarms.
 */
@Composable
private fun ReminderOffer() {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val p = org.fortressofmuslim.app.ui.theme.LocalPwa.current
    fun turnOn() = scope.launch {
        app.settings.setRemindersEnabled(true)
        app.settings.setReminderOfferDone()
        delay(250); Reminders.schedule(context)
        if (android.os.Build.VERSION.SDK_INT >= 31 && !Reminders.canUseExactAlarms(context)) runCatching {
            context.startActivity(
                android.content.Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, android.net.Uri.parse("package:${context.packageName}")),
            )
        }
    }
    val notifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) turnOn() else {
            app.settings.setReminderOfferDone()
            Toast.makeText(context, "Notifications are blocked, so reminders can't show. You can allow them later in Settings.", Toast.LENGTH_LONG).show()
        }
    }
    val shape = RoundedCornerShape(1.rd)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(p.paper).border(1.dp, p.line, shape).padding(1.rd),
        verticalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        T("Get a reminder at each prayer time?", 1.rsp, p.ink, weight = 700)
        T("A notification at Fajr, Dhuhr, Asr, Maghrib and Isha, even with the app closed. You can add the adhan and Sunnah reminders in Settings.", 0.85.rsp, p.muted)
        Row(horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
            org.fortressofmuslim.app.ui.quran.SmallAction("Turn on", secondary = false, Modifier.weight(1f)) {
                if (android.os.Build.VERSION.SDK_INT >= 33) notifications.launch(Manifest.permission.POST_NOTIFICATIONS) else turnOn()
            }
            org.fortressofmuslim.app.ui.quran.SmallAction("Not now", secondary = true, Modifier.weight(1f)) { app.settings.setReminderOfferDone() }
        }
    }
}

/** .prayer-next-card: the sky behind, the next prayer and its time in front. */
@Composable
private fun NextCard(place: Place?, name: String?, time: ClockTime?, minutes: Int?, now: LocalDateTime) {
    var cardTop by remember { mutableFloatStateOf(0f) }
    var labelAt by remember { mutableFloatStateOf(0f) }
    val shape = RoundedCornerShape(1.25.rd)
    Box(
        Modifier.fillMaxWidth().heightIn(min = 18.rd).clip(shape)
            .background(Brush.linearGradient(listOf(Color(0xFF1C4E73), Color(0xFF071A29)), start = Offset(0f, 0f), end = Offset(400f, 1100f)))
            .border(1.dp, Color(0x40B0C8D7), shape)
            .onGloballyPositioned { cardTop = it.positionInRoot().y },
        contentAlignment = Alignment.BottomStart,
    ) {
        if (place != null) {
            // Artwork animation set to Still (or the device's reduced motion) keeps the sky still, as .sky-static does.
            val context = LocalContext.current
            val motion by FortressApp.instance.settings.state.collectAsStateWithLifecycle()
            val animate = org.fortressofmuslim.app.ui.more.ArtMotion.effective(context, motion.artMotion) != "still"
            Sky(place.latitude, place.longitude, now, (labelAt - cardTop).coerceAtLeast(0f), Modifier.matchParentSize(), animate = animate)
        }
        val style = TextStyle(shadow = CardShadow)
        Column(Modifier.fillMaxWidth().padding(horizontal = 1.4.rd, vertical = 1.25.rd), verticalArrangement = Arrangement.spacedBy(0.15.rd)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.8.rd)) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(0.15.rd)) {
                    T(
                        "NEXT PRAYER", 0.65.rsp, CardInk, Modifier.alpha(0.72f).onGloballyPositioned { labelAt = it.positionInRoot().y },
                        weight = 700, letterSpacing = 0.14, style = style,
                    )
                    T(name ?: "–", 1.85.rsp, CardInk, weight = 650, lineHeight = 1.2, style = style)
                }
                T(time?.format12() ?: "––:––", 1.3.rsp, CardInk, weight = 600, style = style.copy(fontFeatureSettings = Tabular))
            }
            if (minutes != null) {
                val h = minutes / 60; val m = minutes % 60
                T(if (h > 0) "in ${h}h ${m}m" else "in ${m}m", 0.78.rsp, CardInk, Modifier.alpha(0.72f), style = style)
            }
        }
    }
}

/** Whether a device fix was taken since the app opened (the website's "device" source). */
private object FreshFix { var value by androidx.compose.runtime.mutableStateOf(false) }

/**
 * The location row, its hint and the hand-entry form, shared by Prayer Times and Qibla
 * (the website wires both tabs through the same prayer.js helpers).
 */
@Composable
fun LocationSection(place: Place?, onChanged: () -> Unit = {}) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var locating by remember { mutableStateOf(false) }
    var hint by remember { mutableStateOf<String?>(null) }
    var formOpen by rememberSaveable { mutableStateOf(false) }

    fun locate() = scope.launch {
        locating = true; hint = null
        val fix = Locate.current(context)
        locating = false
        if (fix == null) {
            formOpen = true
            hint = "Could not get a location fix. Try again near a window or outdoors, or enter coordinates below -- they are saved on this device."
        } else {
            formOpen = false
            app.settings.setPlace(Place(fix.latitude, fix.longitude)); FreshFix.value = true; onChanged()
        }
    }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) locate() else {
            formOpen = true
            hint = "Location is blocked for this app, so it cannot ask again. Allow it from the app info screen, then tap \"Try device location again\". Or enter coordinates below."
        }
    }
    // Location already allowed but none saved yet (allowed from the system dialog or app info): find it now.
    LaunchedEffect(Unit) {
        val allowed = androidx.core.content.ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            android.content.pm.PackageManager.PERMISSION_GRANTED
        if (place == null && allowed && !locating) locate()
    }
    val requestLocation = { permission.launch(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION)) }

    Column {
        LocationRow(
            label = when {
                locating -> "Locating..."
                place == null -> "Location needed."
                else -> {
                    // prayer.js: manual / cached / device. A fix taken since the app opened is "Current".
                    val source = when { place.manual -> "Manual location"; FreshFix.value -> "Current location"; else -> "Last known location" }
                    "$source: ${"%.3f".format(java.util.Locale.US, place.latitude)}, ${"%.3f".format(java.util.Locale.US, place.longitude)}"
                }
            },
            button = if (place == null) "Allow location" else "Change",
            onButton = requestLocation,
        )
        hint?.let { T(it, 0.82.rsp, LocalPwa.current.muted, Modifier.padding(top = 0.35.rd), lineHeight = 1.45) }
    }
    if (formOpen || (place == null && !locating)) LocationForm(
        onSave = { lat, lng ->
            formOpen = false; hint = null
            scope.launch { app.settings.setPlace(Place(lat, lng, manual = true)); onChanged() }
            Toast.makeText(context, "Location saved.", Toast.LENGTH_SHORT).show()
        },
        onCancel = { formOpen = false },
        onRetry = requestLocation,
    )
}

/** .prayer-location-row */
@Composable
private fun LocationRow(label: String, button: String, onButton: () -> Unit) {
    val p = LocalPwa.current
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.6.rd)) {
        T(label, 0.85.rsp, p.muted, Modifier.weight(1f))
        TextButton(button, onButton, 0.85.rsp)
    }
}

/** .prayer-location-form: latitude and longitude typed by hand. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LocationForm(onSave: (Double, Double) -> Unit, onCancel: () -> Unit, onRetry: () -> Unit) {
    val p = LocalPwa.current
    val context = LocalContext.current
    var lat by rememberSaveable { mutableStateOf("") }
    var lng by rememberSaveable { mutableStateOf("") }
    Column(
        Modifier.fillMaxWidth().box(0.7.rd, p.paperStrong).padding(0.9.rd),
        verticalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(0.6.rd)) {
            CoordinateField("Latitude", "e.g. 21.4225", lat, Modifier.weight(1f)) { lat = it }
            CoordinateField("Longitude", "e.g. 39.8262", lng, Modifier.weight(1f)) { lng = it }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(0.7.rd), verticalArrangement = Arrangement.spacedBy(0.7.rd), itemVerticalAlignment = Alignment.CenterVertically) {
            SmallAction("Save location", secondary = false) {
                val la = lat.toDoubleOrNull(); val lo = lng.toDoubleOrNull()
                if (la == null || lo == null || abs(la) > 90 || abs(lo) > 180) {
                    Toast.makeText(context, "Enter a valid latitude (-90 to 90) and longitude (-180 to 180).", Toast.LENGTH_SHORT).show()
                } else onSave(la, lo)
            }
            TextButton("Cancel", onCancel, 1.rsp)
            TextButton("Try device location again", onRetry, 1.rsp)
        }
    }
}

@Composable
private fun CoordinateField(label: String, placeholder: String, value: String, modifier: Modifier, onChange: (String) -> Unit) {
    val p = LocalPwa.current
    Column(modifier, verticalArrangement = Arrangement.spacedBy(0.3.rd)) {
        T(label, 0.78.rsp, p.muted, weight = 700)
        BasicTextField(
            value, { v -> onChange(v.filter { it.isDigit() || it == '.' || it == '-' }.take(12)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            textStyle = WebTextStyle.copy(color = p.ink, fontSize = 0.78.rsp),
            cursorBrush = SolidColor(p.ink),
            decorationBox = { inner ->
                Box(Modifier.fillMaxWidth().heightIn(min = 2.6.rd).box(0.5.rd, p.paper).padding(horizontal = 0.7.rd), contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) T(placeholder, 0.78.rsp, Color(0xFF757575))
                    inner()
                }
            },
        )
    }
}

/** .prayer-row, with -sunrise (dashed, faded) and -active (the next prayer). */
@Composable
private fun PrayerRow(label: String, time: ClockTime?, estimated: Boolean, sunrise: Boolean, active: Boolean) {
    val p = LocalPwa.current
    val radius = 0.6.rd
    val frame = when {
        sunrise -> Modifier.alpha(0.75f).dashedBox(radius, p.line, p.paperStrong)
        active -> Modifier.box(radius, mix(p.accentStrong, 0.1f, p.paperStrong), border = p.accentStrong)
        else -> Modifier.box(radius, p.paperStrong)
    }
    Row(
        Modifier.fillMaxWidth().then(frame).padding(horizontal = 0.9.rd, vertical = 0.7.rd),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.3.rd)) {
            T(label, 1.rsp, p.ink, weight = 750)
            if (estimated) T("estimated", 1.rsp, p.ink)
        }
        T(
            time?.format12() ?: "--:--", 1.rsp, if (active) p.accentStrong else p.muted,
            weight = if (active) 800 else 400, style = TextStyle(fontFeatureSettings = Tabular),
        )
    }
}

/** .prayer-estimated-note: why a time is estimated, or blank, at this latitude. */
@Composable
private fun EstimatedNote(list: List<Triple<String, String, ClockTime?>>, estimated: List<String>, rule: String) {
    val p = LocalPwa.current
    fun names(items: List<String>) = if (items.size <= 1) items.firstOrNull().orEmpty() else items.dropLast(1).joinToString(", ") + " and " + items.last()
    val blank = list.filter { it.third == null && it.first !in estimated }
    if (estimated.isEmpty() && blank.isEmpty()) return
    val text = when {
        estimated.isEmpty() -> {
            val many = blank.size > 1
            "${names(blank.map { it.second })} ${if (many) "do" else "does"} not occur at this latitude on this date. Choose a high-latitude convention in Settings to estimate ${if (many) "them" else "it"}."
        }
        estimated.size >= 6 -> "The sun does not rise or set here on this date, so every time is taken from the nearest latitude where it does (48°). Check these against your local mosque."
        else -> {
            val label = (PrayerTimes.highLatitudeRules.firstOrNull { it.first == rule }?.second ?: "angle-based")
                .replace(" (recommended)", "").lowercase()
            val many = estimated.size > 1
            "${names(list.filter { it.first in estimated }.map { it.second })} cannot be observed at this latitude on this date, and ${if (many) "are" else "is"} estimated using the $label convention. You can change this in Settings."
        }
    }
    T(text, 1.rsp, p.ink)
}
