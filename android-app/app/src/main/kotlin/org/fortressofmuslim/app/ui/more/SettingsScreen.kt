package org.fortressofmuslim.app.ui.more

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.reminders.Adhan
import org.fortressofmuslim.app.reminders.Reminders
import org.fortressofmuslim.app.reminders.Sunnah
import org.fortressofmuslim.app.ui.quran.SmallAction
import org.fortressofmuslim.app.ui.theme.LocalDarkTheme
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Glyph
import org.fortressofmuslim.app.ui.web.RoundButton
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import org.fortressofmuslim.core.Backup
import org.fortressofmuslim.core.PrayerTimes
import org.fortressofmuslim.core.QuranAudio

/** The website's settings dialog opens over whatever page is showing, so it lives above the pages. */
object SettingsSheet {
    var open by mutableStateOf(false)
}

private val Warning = Color(0xFFB7791F)
private val Tick = WebIcon("M5 12.5l4.5 4.5L19 7.5" to false)

/** The old route still opens the dialog, over the page it was opened from. */
@Composable
fun SettingsScreen(nav: NavHostController) {
    LaunchedEffect(Unit) { SettingsSheet.open = true; nav.popBackStack() }
}

/** .settings-dialog: a card of accordion groups over a dimmed page. */
@Composable
fun BoxScope.SettingsOverlay(nav: NavHostController) {
    if (!SettingsSheet.open) return
    val p = LocalPwa.current
    val close = { SettingsSheet.open = false }
    BackHandler(onBack = close)
    var openGroup by remember { mutableStateOf<String?>(null) }
    Box(
        Modifier.matchParentSize().background(Color(0x61000000))
            .clickable(remember { MutableInteractionSource() }, indication = null, onClick = close)
            .systemBarsPadding(),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.widthIn(max = 27.rd).fillMaxWidth(0.92f).padding(vertical = 1.rd)
                .themeShadow(1.rd).box(1.rd, p.paperStrong)
                .clickable(remember { MutableInteractionSource() }, indication = null) {}
                .verticalScroll(rememberScrollState())
                .padding(1.rd),
        ) {
            Row(Modifier.fillMaxWidth().padding(bottom = 0.75.rd), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
                T("Settings", 1.2.rsp, p.ink, Modifier.weight(1f), weight = 700)
                RoundButton(2.5.rd, close) { Glyph("×", 1.45.rsp, p.accentStrong) }
            }
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(0.85.rd)).background(p.paper).border(1.dp, p.line, RoundedCornerShape(0.85.rd))) {
                val toggle = { key: String -> openGroup = if (openGroup == key) null else key }
                Group("appearance", "Appearance", "Dark mode, Arabic text size, home screen", openGroup, first = true, toggle) { AppearancePanel() }
                Group("quran", "Quran", "Tajweed, reading mode, offline download", openGroup, first = false, toggle) { QuranPanel() }
                Group("prayer", "Prayer & Qibla", "Calculation method, Asr method", openGroup, first = false, toggle) { PrayerPanel() }
                Group("reminders", "Reminders", "Prayer notifications, morning & evening adhkar", openGroup, first = false, toggle) { RemindersPanel() }
                Group("data", "Data", "Install app, backup, storage", openGroup, first = false, toggle) { DataPanel() }
                Group("about", "About", "Version info", openGroup, first = false, toggle) { AboutPanel(nav, close) }
            }
        }
    }
}

/** .settings-group: the category row and, when open, its panel. */
@Composable
private fun Group(key: String, title: String, small: String, open: String?, first: Boolean, onToggle: (String) -> Unit, panel: @Composable ColumnScope.() -> Unit) {
    val p = LocalPwa.current
    val isOpen = open == key
    Column(Modifier.fillMaxWidth().topRule(!first)) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = 3.5.rd).press { onToggle(key) }.padding(horizontal = 1.rd, vertical = 0.85.rd),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(1.rd),
        ) {
            Column(Modifier.weight(1f)) {
                T(title, 1.rsp, if (isOpen) p.accentStrong else p.ink, weight = 700)
                T(small, 0.8.rsp, p.muted, Modifier.padding(top = 0.15.rd), lineHeight = 1.35)
            }
            T("›", 1.35.rsp, p.muted, Modifier.rotate(if (isOpen) 90f else 0f), lineHeight = 1.0)
        }
        if (isOpen) Column(Modifier.fillMaxWidth().background(mix(p.accent, 0.05f)).topRule(true), content = panel)
    }
}

@Composable
internal fun Modifier.topRule(on: Boolean): Modifier {
    if (!on) return this
    val line = LocalPwa.current.line
    return drawBehind { drawLine(line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx()) }
}

/** .setting-row: a title and its note on the left, the control on the right. */
@Composable
internal fun SettingRow(title: String, small: String?, ruled: Boolean, indent: Boolean = false, control: @Composable () -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().topRule(ruled).heightIn(min = 3.5.rd)
            .padding(start = if (indent) 1.9.rd else 1.rd, end = 1.rd, top = 0.85.rd, bottom = 0.85.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(1.rd),
    ) {
        Column(Modifier.weight(1f)) {
            T(title, 1.rsp, p.ink, weight = 700)
            if (small != null) T(small, 0.8.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.4)
        }
        control()
    }
}

/** .setting-row.setting-row-stack: the control sits under the text, full width. */
@Composable
internal fun StackRow(title: String, small: String?, ruled: Boolean, control: @Composable () -> Unit) {
    val p = LocalPwa.current
    Column(
        Modifier.fillMaxWidth().topRule(ruled).heightIn(min = 3.5.rd).padding(horizontal = 1.rd, vertical = 0.85.rd),
        verticalArrangement = Arrangement.spacedBy(0.55.rd),
    ) {
        Column {
            T(title, 1.rsp, p.ink, weight = 700)
            if (small != null) T(small, 0.8.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.4)
        }
        control()
    }
}

/** A checkbox drawn the way Chrome draws one with accent-color set. */
@Composable
private fun Check(checked: Boolean, onChange: (Boolean) -> Unit) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(3.dp)
    Box(
        Modifier.size(1.4.rd).clip(shape)
            .background(if (checked) p.accentStrong else p.paperStrong)
            .then(if (checked) Modifier else Modifier.border(1.5.dp, p.muted, shape))
            .press { onChange(!checked) },
        contentAlignment = Alignment.Center,
    ) {
        if (checked) SvgIcon(Tick, 1.1.rd, if (p.dark) p.paperStrong else Color.White, stroke = 3f)
    }
}

/** .setting-row select */
@Composable
private fun Select(options: List<Pair<String, String>>, value: String, onChange: (String) -> Unit) {
    val p = LocalPwa.current
    var open by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxWidth()) {
        Row(
            Modifier.fillMaxWidth().box(0.55.rd, p.paperStrong).press { open = true }.padding(horizontal = 0.7.rd, vertical = 0.6.rd),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            T(options.firstOrNull { it.first == value }?.second ?: options.firstOrNull()?.second.orEmpty(), 0.95.rsp, p.ink, Modifier.weight(1f), maxLines = 1)
            SvgIcon(WebIcon("m6 9 6 6 6-6" to false), 0.95.rd, p.ink, stroke = 2.4f)
        }
        DropdownMenu(open, onDismissRequest = { open = false }, containerColor = p.paperStrong) {
            options.forEach { (key, label) ->
                DropdownMenuItem(text = { T(label, 0.95.rsp, if (key == value) p.accentStrong else p.ink, weight = if (key == value) 700 else 400) }, onClick = { onChange(key); open = false })
            }
        }
    }
}

/** .reminder-note: an amber-edged line explaining why reminders can't fire yet. */
@Composable
private fun Note(text: String, onClick: (() -> Unit)? = null) {
    val p = LocalPwa.current
    T(
        text, 0.8.rsp, p.muted,
        Modifier.fillMaxWidth().background(mix(Warning, 0.1f, p.paper))
            .drawBehind { drawRect(Warning, size = androidx.compose.ui.geometry.Size(3.dp.toPx(), size.height)) }
            .then(if (onClick != null) Modifier.press(onClick = onClick) else Modifier)
            .padding(start = 1.rd + 3.dp, end = 1.rd, top = 0.7.rd, bottom = 0.7.rd),
        lineHeight = 1.45,
    )
}

@Composable
private fun AppearancePanel() {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val dark = LocalDarkTheme.current
    SettingRow("Dark mode", "Use a low-light reading theme.", ruled = false) {
        Check(dark) { app.settings.setTheme(if (it) "dark" else "light") }
    }
    SettingRow("Large Arabic", "Make Arabic text more prominent.", ruled = true) {
        Check(s.largeArabic) { app.settings.setLargeArabic(it) }
    }
    SettingRow("Pictures on the home screen", "Show the home screen as cards with artwork. Turn off for a plain list, which is lighter on older phones.", ruled = true) {
        Check(s.advancedUi) { app.settings.setAdvancedUi(it) }
    }
    // #artMotionRow: shown only with the pictures on. The label, the select, then what the choice does.
    if (s.advancedUi) {
        val p = LocalPwa.current
        val reduced = reducedMotion(LocalContext.current)
        Column(
            Modifier.fillMaxWidth().topRule(true).heightIn(min = 3.5.rd).padding(horizontal = 1.rd, vertical = 0.85.rd),
            verticalArrangement = Arrangement.spacedBy(0.55.rd),
        ) {
            T("Artwork animation", 1.rsp, p.ink, weight = 700)
            Select(listOf("optimized" to "Optimized (default)", "full" to "Full animation", "still" to "Still"), s.artMotion) { app.settings.setArtMotion(it) }
            T(ArtMotion.descriptions[s.artMotion].orEmpty(), 0.8.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.4)
            if (reduced) T(
                "Your device\u2019s reduced motion setting is on. Artwork stays still; your choice is saved.",
                0.8.rsp, p.accentStrong, lineHeight = 1.4,
            )
        }
    }
}

@Composable
private fun QuranPanel() {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    SettingRow("Tajweed colouring", "Colour the Arabic by recitation rule.", ruled = false) {
        Check(s.tajweed) { app.settings.setTajweed(it) }
    }
    StackRow("Reading mode", "Pages turn twenty ayahs at a time. Continuous scrolls the whole surah.", ruled = true) {
        Select(listOf("pages" to "Pages", "scroll" to "Continuous scroll"), if (s.paginated) "pages" else "scroll") { app.settings.setPaginated(it == "pages") }
    }
    StackRow("Reciter", "Used for the ayah-by-ayah player.", ruled = true) {
        Select(QuranAudio.reciters.map { it.id to it.name }, s.reciter) { app.settings.setReciter(it) }
    }
    SettingRow("Word by word", "Show each word with its meaning, and tap any word to hear it. Tajweed colouring is not shown in this mode.", ruled = true) {
        Check(s.wordByWord) { app.settings.setWordByWord(it) }
    }
    SettingRow("Follow the recitation", "Scroll to each ayah as it is recited, and keep the screen awake while it plays. Turn off to listen with the screen locked.", ruled = true) {
        Check(s.autoScroll) { app.settings.setAutoScroll(it) }
    }
    StackRow(
        "Lock-screen next and previous",
        "What the skip buttons on the lock screen, in the notification and on headphones move by. By surah, previous first goes back to the start of the surah that is playing. The player in the app always moves by ayah.",
        ruled = true,
    ) {
        Select(listOf("ayah" to "Skip by ayah", "surah" to "Skip by surah"), s.skip) { app.settings.setSkip(it) }
    }
}

@Composable
private fun PrayerPanel() {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s by app.settings.state.collectAsStateWithLifecycle()
    val reschedule = { scope.launch { delay(250); Reminders.schedule(context) } }
    StackRow("Calculation method", "Sets the Fajr/Isha angles used to compute your prayer times.", ruled = false) {
        Select(PrayerTimes.methods.map { it.key to it.label }, s.method) { app.settings.setMethod(it); reschedule() }
    }
    StackRow("High latitude", "Above about 48° the sun does not always reach the Fajr and Isha angles. This chooses how those are estimated.", ruled = true) {
        Select(PrayerTimes.highLatitudeRules, s.highLatitude) { app.settings.setHighLatitude(it); reschedule() }
    }
    StackRow("Asr calculation", "Hanafi uses a longer shadow length, so Asr falls later.", ruled = true) {
        Select(PrayerTimes.asrMethods.map { it.key to it.label }, s.asr) { app.settings.setAsr(it); reschedule() }
    }
}

@Composable
private fun RemindersPanel() {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s by app.settings.state.collectAsStateWithLifecycle()
    fun reschedule() = scope.launch { delay(250); Reminders.schedule(context) }
    // Read the phone's settings again each time the person comes back from changing them.
    var resumed by remember { mutableIntStateOf(0) }
    LifecycleResumeEffect(Unit) { resumed++; onPauseOrDispose { } }
    val notificationsOn = remember(resumed) { Reminders.notificationsAllowed(context) }
    val exactOn = remember(resumed) { Reminders.canUseExactAlarms(context) }
    val batteryLimited = remember(resumed) { Reminders.batteryRestricted(context) }
    var next by remember { mutableStateOf<Pair<String, java.time.ZonedDateTime>?>(null) }
    LaunchedEffect(s, resumed) { next = withContext(Dispatchers.Default) { runCatching { Reminders.nextReminder(s) }.getOrNull() } }
    val openExactAlarms = { context.startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}"))) }
    var blocked by remember { mutableStateOf(false) }
    val notifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        blocked = !granted
        scope.launch {
            app.settings.setRemindersEnabled(granted); reschedule()
            // Without exact alarms Android may hold reminders back, so ask for them straight away.
            if (granted && Build.VERSION.SDK_INT >= 31 && !Reminders.canUseExactAlarms(context)) runCatching { openExactAlarms() }
        }
    }
    SettingRow(
        "Prayer reminders",
        "Reminders for prayer times, adhkar and Sunnah practices, worked out on your phone -- no account, and nothing sent anywhere.",
        ruled = false,
    ) {
        Check(s.remindersEnabled) { on ->
            if (on && Build.VERSION.SDK_INT >= 33) notifications.launch(Manifest.permission.POST_NOTIFICATIONS)
            else scope.launch {
                app.settings.setRemindersEnabled(on); reschedule()
                if (on && Build.VERSION.SDK_INT >= 31 && !Reminders.canUseExactAlarms(context)) runCatching { openExactAlarms() }
            }
        }
    }
    if (blocked && !notificationsOn) Note("Notifications are blocked for this app -- allow them in the app's notification settings to use reminders.")
    if (s.place == null) Note("Set your location on the Prayer Times or Qibla tab first so reminders know when to fire.")
    if (s.remindersEnabled) {
        val n = next
        SettingRow(
            "Next reminder",
            if (n == null) "None yet." else {
                val day = when (n.second.toLocalDate()) {
                    java.time.LocalDate.now() -> ""
                    java.time.LocalDate.now().plusDays(1) -> " tomorrow"
                    else -> " on " + n.second.format(java.time.format.DateTimeFormatter.ofPattern("EEE d MMM", java.util.Locale.ENGLISH))
                }
                "${n.first} at ${Reminders.clock(n.second)}$day."
            },
            ruled = true, indent = true,
        ) {
            org.fortressofmuslim.app.ui.web.TextButton("Test", {
                Reminders.sendTest(context)
                android.widget.Toast.makeText(context, "A test reminder will arrive in about 10 seconds.", android.widget.Toast.LENGTH_LONG).show()
            })
        }
        if (!notificationsOn) {
            Note("Notifications are turned off for this app, so reminders can't show. Tap here to turn them on.") {
                context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
            }
        }
        if (Build.VERSION.SDK_INT >= 31 && !exactOn) {
            Note("Reminders may come late until you allow alarms and reminders for this app. Tap here to allow them.") { openExactAlarms() }
        }
        if (batteryLimited) {
            Note("Your phone may pause this app to save battery, which can hold reminders back. Tap here, open Battery and choose Unrestricted.") {
                context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}")))
            }
        }
        val allPrayers = Reminders.prayerKinds.all { it.first in s.prayerReminders }
        SettingRow("Prayer times", "Notify at Fajr, Dhuhr, Asr, Maghrib and Isha.", ruled = true, indent = true) {
            Check(allPrayers) { on -> scope.launch { Reminders.prayerKinds.forEach { app.settings.setPrayerReminder(it.first, on) }; reschedule() } }
        }
        SettingRow(
            "Play the adhan",
            "The full adhan at each prayer you're reminded of. It stays quiet when your phone is on silent, vibrate or Do Not Disturb, and the notification has a Stop button.",
            ruled = true, indent = true,
        ) {
            Check(s.adhan) { on -> scope.launch { app.settings.setAdhan(on); reschedule() } }
        }
        if (s.adhan) {
            SettingRow("Hear the adhan", "Plays it now, at your alarm volume.", ruled = true, indent = true) {
                org.fortressofmuslim.app.ui.web.TextButton("Play", {
                    Adhan.start(context, "test", "Adhan", "")
                })
            }
        }
        SettingRow("Morning adhkar", "15 minutes after Fajr.", ruled = true, indent = true) {
            Check(s.morningAdhkar) { on -> scope.launch { app.settings.setMorningAdhkar(on); reschedule() } }
        }
        SettingRow("Evening adhkar", "15 minutes after Asr.", ruled = true, indent = true) {
            Check(s.eveningAdhkar) { on -> scope.launch { app.settings.setEveningAdhkar(on); reschedule() } }
        }
        for ((key, title, small) in Sunnah.kinds) {
            SettingRow(title, small, ruled = true, indent = true) {
                Check(Sunnah.enabled(key, s)) { on -> scope.launch { app.settings.setSunnah(key, on); reschedule() } }
            }
        }
    }
}

@Composable
private fun DataPanel() {
    val app = FortressApp.instance
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val toast = { text: String -> android.widget.Toast.makeText(context, text, android.widget.Toast.LENGTH_SHORT).show() }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            val text = try {
                val raw = withContext(Dispatchers.IO) { context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }.orEmpty() }
                val backup = Backup.parse(raw)
                val matched = app.settings.importBackup(backup, app.content.duas.associate { it.uid to it.id })
                delay(250)
                Reminders.schedule(context)
                Backup.summary(backup, matched)
            } catch (e: Exception) {
                e.message ?: "The backup file could not be read."
            }
            toast(text)
        }
    }
    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            val ok = runCatching {
                val json = exportBackup(context)
                withContext(Dispatchers.IO) { context.contentResolver.openOutputStream(uri)?.use { it.write(json.toByteArray()) } }
            }.isSuccess
            toast(if (ok) "Backup exported." else "The backup could not be saved.")
        }
    }
    SettingRow("Install app", "Already installed on this device.", ruled = false) {}
    StackRow("Backup", "Export or restore favourites and settings.", ruled = true) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(0.5.rd)) {
            SmallAction("Export", secondary = false, Modifier.weight(1f)) {
                exportLauncher.launch("fortress-of-muslim-backup-${java.time.LocalDate.now()}.json")
            }
            SmallAction("Import", secondary = true, Modifier.weight(1f)) {
                importLauncher.launch(arrayOf("application/json", "text/plain", "application/octet-stream"))
            }
        }
    }
    StoragePanelRows()
}

@Composable
private fun AboutPanel(nav: NavHostController, close: () -> Unit) {
    val p = LocalPwa.current
    val app = FortressApp.instance
    val context = LocalContext.current
    val version = remember { runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull().orEmpty() }
    SettingRow("Walkthrough", "Show the first-run introduction again.", ruled = false) {
        SmallAction("Show", secondary = false) { close(); app.settings.replayOnboarding() }
    }
    SettingRow("Rate the app", "Tell others what you think on Google Play.", ruled = true) {
        SmallAction("Rate", secondary = true) {
            val activity = generateSequence(context) { (it as? android.content.ContextWrapper)?.baseContext }
                .filterIsInstance<android.app.Activity>().firstOrNull()
            if (activity != null) org.fortressofmuslim.app.store.PlayStore.askForReview(activity, fallbackToStore = true)
            else org.fortressofmuslim.app.store.PlayStore.openStorePage(context)
        }
    }
    T("Version $version", 0.86.rsp, p.muted, Modifier.fillMaxWidth().padding(1.rd), align = androidx.compose.ui.text.style.TextAlign.Center)
}

/** art-motion.js: what each Artwork animation choice does. */
object ArtMotion {
    val descriptions = mapOf(
        "optimized" to "Gentle light and limited movement, balanced for everyday devices.",
        "full" to "Richer skies, drifting clouds and extra movement for more capable devices.",
        "still" to "Keep every illustration still for the lightest experience.",
    )

    /** The mode the artwork actually uses: still whenever the device asks for reduced motion. */
    fun effective(context: android.content.Context, choice: String): String = if (reducedMotion(context)) "still" else choice
}

/** Android's "Remove animations" (animator duration scale 0), the counterpart of prefers-reduced-motion. */
fun reducedMotion(context: android.content.Context): Boolean =
    android.provider.Settings.Global.getFloat(context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
