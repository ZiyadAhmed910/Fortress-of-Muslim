package org.fortressofmuslim.core

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.longOrNull

/**
 * What the app takes from a backup file exported by the PWA (Settings > Export backup,
 * pwa-website/js/userData.js). Anything missing or out of range is left null, so an import only
 * changes what the file really holds.
 */
data class BackupData(
    val favouriteDuaUids: List<String>,
    val method: String?,
    val asr: String?,
    val highLatitude: String?,
    val latitude: Double?,
    val longitude: Double?,
    val remindersEnabled: Boolean?,
    val morningAdhkar: Boolean?,
    val eveningAdhkar: Boolean?,
    val darkMode: Boolean?,
    val favouriteSurahs: List<Int>,
    /** "surah:ayah" */
    val favouriteAyahs: List<String>,
    val lastRead: Pair<Int, Int>?,
    val tajweed: Boolean?,
    val reciter: String?,
    val repeat: String?,
    val wordByWord: Boolean?,
    val autoScroll: Boolean?,
    /** The lock screen's next and previous: "ayah" or "surah". */
    val skip: String? = null,
    val tasbihLifetime: Long?,
    val advancedUi: Boolean? = null,
    val artMotion: String? = null,
    val paginated: Boolean? = null,
)

class BackupException(message: String) : Exception(message)

object Backup {
    const val KIND = "fortress-of-muslim-user-data"
    private val ayahKey = Regex("^(\\d{1,3}):(\\d{1,3})$")

    private fun JsonElement?.obj() = this as? JsonObject
    private fun JsonElement?.prim() = this as? JsonPrimitive
    private fun JsonObject?.str(key: String) = this?.get(key).prim()?.takeIf { it.isString }?.content
    private fun JsonObject?.bool(key: String) = this?.get(key).prim()?.booleanOrNull
    private fun JsonObject?.num(key: String) = this?.get(key).prim()?.takeIf { !it.isString }?.doubleOrNull

    fun parse(text: String): BackupData {
        val root = runCatching { Json.parseToJsonElement(text) }.getOrNull().obj()
            ?: throw BackupException("The backup file could not be read.")
        if (root.str("kind") != KIND) throw BackupException("This is not a Fortress of Muslim backup.")
        val settings = root["settings"].obj()
        val quran = root["quran"].obj()
        val audio = root["quranAudio"].obj()
        val tasbih = root["tasbih"].obj()

        val lat = settings.num("manualLatitude")?.takeIf { it in -90.0..90.0 }
        val lng = settings.num("manualLongitude")?.takeIf { it in -180.0..180.0 }
        val surahs = (quran?.get("favouriteSurahs") as? JsonArray).orEmpty()
            .mapNotNull { it.prim()?.intOrNull }.filter { it in 1..114 }.distinct()
        val ayahs = (quran?.get("favouriteAyahs") as? JsonArray).orEmpty().mapNotNull { entry ->
            when (entry) {
                is JsonPrimitive -> entry.takeIf { it.isString }?.content
                is JsonObject -> entry.str("k")
                else -> null
            }
        }.filter { ayahKey.matches(it) }.distinct()
        val last = quran?.get("lastRead").obj()?.let { l ->
            val s = l["surah"].prim()?.intOrNull
            val a = l["ayah"].prim()?.intOrNull ?: 1
            if (s != null && s in 1..114) s to a.coerceAtLeast(1) else null
        }
        return BackupData(
            favouriteDuaUids = (root["favourites"] as? JsonArray).orEmpty().mapNotNull { it.prim()?.takeIf { p -> p.isString }?.content },
            method = settings.str("calculationMethod")?.takeIf { k -> PrayerTimes.methods.any { it.key == k } },
            asr = settings.str("asrMethod")?.takeIf { k -> PrayerTimes.asrMethods.any { it.key == k } },
            highLatitude = settings.str("highLatitudeRule")?.takeIf { k -> PrayerTimes.highLatitudeRules.any { it.first == k } },
            latitude = if (lat != null && lng != null) lat else null,
            longitude = if (lat != null && lng != null) lng else null,
            remindersEnabled = settings.bool("remindersEnabled"),
            morningAdhkar = settings.bool("morningAdhkarEnabled"),
            eveningAdhkar = settings.bool("eveningAdhkarEnabled"),
            darkMode = settings.bool("darkMode"),
            favouriteSurahs = surahs,
            favouriteAyahs = ayahs,
            lastRead = last,
            tajweed = quran.bool("tajweed"),
            reciter = audio.str("reciter")?.takeIf { id -> QuranAudio.reciters.any { it.id == id } },
            repeat = audio.str("repeat")?.takeIf { it in listOf("off", "ayah", "surah") },
            wordByWord = audio.bool("wordMode"),
            autoScroll = audio.bool("autoScroll"),
            skip = audio.str("skip")?.takeIf { it in listOf("ayah", "surah") },
            tasbihLifetime = tasbih?.get("totalLifetimeCount").prim()?.longOrNull?.takeIf { it >= 0 },
            advancedUi = settings.bool("advancedUi"),
            artMotion = settings.str("artMotion")?.takeIf { it in listOf("optimized", "full", "still") },
            paginated = quran.bool("paginated"),
        )
    }

    /** One line saying what an import brought in. */
    fun summary(b: BackupData, duasMatched: Int): String = buildList {
        if (duasMatched > 0) add("$duasMatched favourite duas")
        if (b.favouriteSurahs.isNotEmpty()) add("${b.favouriteSurahs.size} favourite surahs")
        if (b.favouriteAyahs.isNotEmpty()) add("${b.favouriteAyahs.size} saved ayahs")
        if (b.latitude != null) add("your location")
        if (b.lastRead != null) add("your reading place")
    }.let { if (it.isEmpty()) "Settings imported." else "Imported " + it.joinToString(", ") + "." }
}
