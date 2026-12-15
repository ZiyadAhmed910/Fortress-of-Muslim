package org.fortressofmuslim.app.ui.more

import android.content.Context
import android.os.StatFs
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.AudioFiles
import org.fortressofmuslim.app.ui.quran.SmallAction
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.core.Backup
import org.fortressofmuslim.core.QuranAudio
import java.io.File

/** js/storage.js formatBytes: decimal units, one decimal under 10. */
internal fun formatBytes(bytes: Long): String {
    if (bytes <= 0) return "0 bytes"
    val units = listOf("bytes", "KB", "MB", "GB")
    var value = bytes.toDouble()
    var unit = 0
    while (value >= 1000 && unit < units.size - 1) { value /= 1000; unit++ }
    return if (unit == 0) "$bytes bytes" else "%.${if (value < 10) 1 else 0}f %s".format(java.util.Locale.US, value, units[unit])
}

private class Measured(val files: Int, val bytes: Long)

private fun measure(dir: File): Measured {
    val files = dir.walkTopDown().filter { it.isFile }.toList()
    return Measured(files.size, files.sumOf { it.length() })
}

/** One saved surah of one reciter: how many ayah files and their size. */
private class SavedSurah(val surah: Int, val ayahs: Int, val bytes: Long)
private class ReciterGroup(val reciter: String, val surahs: List<SavedSurah>)

private class StorageState(
    val used: Long,
    val available: Long,
    val duas: Measured,
    val quran: Measured,
    val app: Measured,
    val library: List<ReciterGroup>,
)

private fun duaDir(context: Context) = File(context.filesDir, "duas")
private fun audioDir(context: Context) = File(context.filesDir, "audio")

private fun readStorage(context: Context): StorageState {
    val duas = measure(duaDir(context))
    val quran = measure(audioDir(context))
    val info = context.applicationInfo
    val apks = listOfNotNull(info.sourceDir) + info.splitSourceDirs.orEmpty()
    val app = Measured(apks.size, apks.sumOf { File(it).length() })
    val library = QuranAudio.reciters.mapNotNull { reciter ->
        val files = AudioFiles.reciterDir(context, reciter.id).listFiles().orEmpty()
            .filter { it.isFile && it.name.length == 10 && it.name.endsWith(".mp3") }
        val surahs = files.groupBy { it.name.take(3).toIntOrNull() ?: 0 }
            .filterKeys { it in 1..114 }
            .map { (surah, list) -> SavedSurah(surah, list.size, list.sumOf { it.length() }) }
            .sortedBy { it.surah }
        if (surahs.isEmpty()) null else ReciterGroup(reciter.id, surahs)
    }
    val available = runCatching { StatFs(context.filesDir.path).availableBytes }.getOrDefault(0L)
    return StorageState(duas.bytes + quran.bytes + app.bytes, available, duas, quran, app, library)
}

private const val DUA_DETAIL = "Recordings saved for offline listening. Clearing it only removes downloads; recitation still plays when you are online."
private const val QURAN_DETAIL = "Audio saved for offline listening. Clearing it only removes downloads; recitation still streams when you are online."
private const val APP_DETAIL = "What the app needs to open without a connection. Replaced automatically on each update, so it cannot be cleared here."

private fun files(n: Int) = "$n file${if (n == 1) "" else "s"}"

/**
 * Settings > Data > Storage on this device (index.html #storageSection, settings.js refreshStorage):
 * one line per kind of download with its own size and Clear, the saved surahs under the
 * recitation line, then the app's own files.
 */
@Composable
internal fun StoragePanelRows() {
    val p = LocalPwa.current
    val context = LocalContext.current
    val app = FortressApp.instance
    var refresh by remember { mutableIntStateOf(0) }
    var clearing by remember { mutableStateOf<String?>(null) }
    var removing by remember { mutableStateOf<Pair<String, Int>?>(null) }
    var breakdownOpen by remember { mutableStateOf(false) }
    val state by produceState<StorageState?>(null, refresh) { value = withContext(Dispatchers.IO) { readStorage(context) } }
    val toast = { text: String -> android.widget.Toast.makeText(context, text, android.widget.Toast.LENGTH_SHORT).show() }
    val surahName = { n: Int -> app.content.quranIndex.surahs.firstOrNull { it.number == n }?.nameSimple ?: "Surah $n" }

    val s = state
    StackRow(
        "Storage on this device",
        if (s == null) "Measuring…" else "${formatBytes(s.used)} used of ${formatBytes(s.available)} available",
        ruled = true,
    ) {
        if (s == null) return@StackRow
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(0.1.rd)) {
            StorageRow("Dua recitation", s.duas, DUA_DETAIL, ruled = false) { clearing = "Dua recitation" }
            StorageRow("Quran recitation", s.quran, QURAN_DETAIL, ruled = true) { clearing = "Quran recitation" }
            val count = s.library.sumOf { it.surahs.size }
            if (count > 0) {
                Column(Modifier.fillMaxWidth().padding(bottom = 0.5.rd)) {
                    T(
                        "${if (breakdownOpen) "▾" else "▸"} Saved surahs ($count)", 0.82.rsp, p.muted,
                        Modifier.fillMaxWidth().press { breakdownOpen = !breakdownOpen }.padding(vertical = 0.25.rd),
                    )
                    if (breakdownOpen) s.library.forEach { group ->
                        Column(Modifier.padding(top = 0.4.rd)) {
                            T(QuranAudio.reciter(group.reciter).name, 0.82.rsp, p.ink, weight = 700)
                            Column(Modifier.padding(top = 0.2.rd), verticalArrangement = Arrangement.spacedBy(0.15.rd)) {
                                group.surahs.forEach { saved ->
                                    val info = app.content.quranIndex.surahs.firstOrNull { it.number == saved.surah }
                                    val partial = if (info != null && saved.ayahs < info.ayahCount) " · ${saved.ayahs} of ${info.ayahCount} ayahs" else ""
                                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.6.rd)) {
                                        Column(Modifier.weight(1f)) {
                                            T("${saved.surah}. ${surahName(saved.surah)}", 0.82.rsp, p.ink)
                                            T("${formatBytes(saved.bytes)}$partial", 0.74.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.4)
                                        }
                                        SmallAction("Remove", secondary = true) { removing = group.reciter to saved.surah }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            StorageRow("App files", s.app, APP_DETAIL, ruled = true, onClear = null)
        }
    }

    clearing?.let { label ->
        val detail = if (label == "Dua recitation") DUA_DETAIL else QURAN_DETAIL
        ConfirmDialog("Clear ${label.lowercase()}? $detail", onClose = { clearing = null }, confirm = "OK") {
            clearing = null
            val ok = runCatching { (if (label == "Dua recitation") duaDir(context) else audioDir(context)).deleteRecursively() }.getOrDefault(false)
            toast(if (ok) "$label cleared." else "Could not clear ${label.lowercase()}.")
            refresh++
        }
    }
    removing?.let { (reciter, surah) ->
        val name = surahName(surah)
        ConfirmDialog("Remove $name recited by ${QuranAudio.reciter(reciter).name} from this device? It still plays when you are online.", onClose = { removing = null }, confirm = "OK") {
            removing = null
            AudioFiles.deleteSurah(context, reciter, surah)
            toast("$name removed.")
            refresh++
        }
    }
}

/** .storage-row */
@Composable
private fun StorageRow(label: String, m: Measured, detail: String, ruled: Boolean, onClear: (() -> Unit)?) {
    val p = LocalPwa.current
    val empty = m.files == 0
    Row(
        Modifier.fillMaxWidth().topRule(ruled).padding(vertical = 0.65.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.8.rd),
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(0.12.rd)) {
            T(label, 1.rsp, p.ink, weight = 700)
            T(if (empty && onClear != null) "Nothing saved" else "${formatBytes(m.bytes)} · ${files(m.files)}", 0.78.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.4)
            T(detail, 0.72.rsp, p.muted, Modifier.padding(top = 0.18.rd), lineHeight = 1.35)
        }
        if (onClear != null) SmallAction("Clear", secondary = true, enabled = !empty, onClick = onClear)
    }
}

/** The same file the website's Export backup writes (js/userData.js), so either can restore it. */
internal suspend fun exportBackup(context: Context): String {
    val app = FortressApp.instance
    val s = app.settings.state.value
    val uids = app.content.duas.associate { it.id to it.uid }
    val version = runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull().orEmpty()
    val tasbih = runCatching { Json.parseToJsonElement(s.tasbihJson) as? JsonObject }.getOrNull()
    val root = buildJsonObject {
        put("kind", Backup.KIND)
        put("version", version)
        put("exportedAt", java.time.Instant.now().toString())
        put("favourites", buildJsonArray { s.favouriteDuas.sorted().mapNotNull { uids[it] }.forEach { add(JsonPrimitive(it)) } })
        put("settings", buildJsonObject {
            put("fontScale", s.fontScale)
            put("darkMode", s.theme == "dark")
            put("largeArabic", s.largeArabic)
            put("advancedUi", s.advancedUi)
            put("artMotion", s.artMotion)
            put("calculationMethod", s.method)
            put("asrMethod", s.asr)
            put("highLatitudeRule", s.highLatitude)
            if (s.place != null) { put("manualLatitude", s.place.latitude); put("manualLongitude", s.place.longitude) }
            put("remindersEnabled", s.remindersEnabled)
            put("prayerAdhanEnabled", s.prayerReminders.isNotEmpty())
            put("morningAdhkarEnabled", s.morningAdhkar)
            put("eveningAdhkarEnabled", s.eveningAdhkar)
        })
        put("tasbih", JsonObject((tasbih ?: JsonObject(emptyMap())) + ("totalLifetimeCount" to JsonPrimitive(s.tasbihLifetime))))
        put("quran", buildJsonObject {
            put("favouriteSurahs", buildJsonArray { s.favouriteSurahs.sorted().forEach { add(JsonPrimitive(it)) } })
            put("favouriteAyahs", buildJsonArray { s.favouriteAyahs.forEach { add(JsonPrimitive(it)) } })
            s.lastReadSurah?.let { surah -> put("lastRead", buildJsonObject { put("surah", surah); put("ayah", s.lastReadAyah) }) }
            put("tajweed", s.tajweed)
            put("paginated", s.paginated)
        })
        put("quranAudio", buildJsonObject {
            put("reciter", s.reciter)
            put("repeat", s.repeat)
            put("wordMode", s.wordByWord)
            put("autoScroll", s.autoScroll)
            put("skip", s.skip)
        })
    }
    return Json { prettyPrint = true }.encodeToString(JsonObject.serializer(), root)
}
