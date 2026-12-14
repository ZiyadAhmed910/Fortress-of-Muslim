package org.fortressofmuslim.app.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.doublePreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.fortressofmuslim.core.PrayerTimes
import org.fortressofmuslim.core.QuranAudio

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

/** manual: typed in by hand, so it reads "Manual location" as on the website. */
data class Place(val latitude: Double, val longitude: Double, val manual: Boolean = false)

data class AppSettings(
    // Dark by default, as on the website.
    val theme: String = "dark",
    val arabicSize: Float = 28f,
    val showTransliteration: Boolean = true,
    val showTranslation: Boolean = true,
    val tajweed: Boolean = true,
    val quranTranslation: Boolean = true,
    val wordByWord: Boolean = false,
    val reciter: String = QuranAudio.DEFAULT_RECITER,
    val repeat: String = "off",
    val autoScroll: Boolean = true,
    /** What the lock screen's, notification's and headphones' next and previous move by. */
    val skip: String = "ayah",
    val method: String = PrayerTimes.DEFAULT_METHOD,
    val asr: String = PrayerTimes.DEFAULT_ASR,
    val highLatitude: String = PrayerTimes.DEFAULT_HIGH_LATITUDE,
    val hijriAdjust: Int? = null,
    val place: Place? = null,
    val remindersEnabled: Boolean = false,
    val prayerReminders: Set<String> = setOf("fajr", "dhuhr", "asr", "maghrib", "isha"),
    val morningAdhkar: Boolean = true,
    val eveningAdhkar: Boolean = true,
    /** Play the full adhan at each prayer reminder (Android only; the website can only notify). */
    val adhan: Boolean = false,
    /** Sunnah reminders (Android only): Al-Mulk after Isha, Al-Kahf on Friday, and the rest. */
    val sunnahMulk: Boolean = true,
    val sunnahKahf: Boolean = true,
    val sunnahSleep: Boolean = false,
    val sunnahFasting: Boolean = true,
    val sunnahEvents: Boolean = true,
    val sunnahTahajjud: Boolean = false,
    /** The Prayer Times screen's one-time offer to switch reminders on, once answered. */
    val reminderOfferDone: Boolean = false,
    val favouriteDuas: Set<Int> = emptySet(),
    val favouriteSurahs: Set<Int> = emptySet(),
    /** "surah:ayah" */
    val favouriteAyahs: Set<String> = emptySet(),
    val lastReadSurah: Int? = null,
    val lastReadAyah: Int = 1,
    val tasbihJson: String = "",
    val tasbihLifetime: Long = 0,
    val onboarded: Boolean = false,
    /** The reader's zoom (--font-scale on the website), 0.82 to 1.9 in steps of 0.12. */
    val fontScale: Float = 1f,
    /** Settings > Larger Arabic text (--arabic-scale 1.16 on the website). */
    val largeArabic: Boolean = false,
    /** Settings > Pictures on the home screen (state.advancedUi, on by default). */
    val advancedUi: Boolean = true,
    /** Settings > Artwork animation: optimized, full or still (art-motion.js). */
    val artMotion: String = "optimized",
    /** Settings > Reading mode: pages of twenty ayahs, or the whole surah (quran.js prefs.paginated). */
    val paginated: Boolean = false,
)

/** Settings and personal data, kept in DataStore and read as one value the whole UI observes. */
class SettingsRepository(context: Context, private val scope: CoroutineScope) {
    private val store = context.applicationContext.dataStore

    private object K {
        val theme = stringPreferencesKey("theme")
        val arabicSize = floatPreferencesKey("arabicSize")
        val translit = booleanPreferencesKey("showTransliteration")
        val translation = booleanPreferencesKey("showTranslation")
        val tajweed = booleanPreferencesKey("tajweed")
        val quranTranslation = booleanPreferencesKey("quranTranslation")
        val wordByWord = booleanPreferencesKey("wordByWord")
        val reciter = stringPreferencesKey("reciter")
        val repeat = stringPreferencesKey("repeat")
        val autoScroll = booleanPreferencesKey("autoScroll")
        val skip = stringPreferencesKey("skip")
        val method = stringPreferencesKey("method")
        val asr = stringPreferencesKey("asr")
        val highLatitude = stringPreferencesKey("highLatitude")
        val hijriAdjust = intPreferencesKey("hijriAdjust")
        val lat = doublePreferencesKey("latitude")
        val lng = doublePreferencesKey("longitude")
        val placeManual = booleanPreferencesKey("placeManual")
        val reminders = booleanPreferencesKey("remindersEnabled")
        val prayerReminders = stringSetPreferencesKey("prayerReminders")
        val morning = booleanPreferencesKey("morningAdhkar")
        val evening = booleanPreferencesKey("eveningAdhkar")
        val adhan = booleanPreferencesKey("adhan")
        val sunnah = mapOf(
            "mulk" to booleanPreferencesKey("sunnahMulk"), "kahf" to booleanPreferencesKey("sunnahKahf"),
            "sleep" to booleanPreferencesKey("sunnahSleep"), "fasting" to booleanPreferencesKey("sunnahFasting"),
            "events" to booleanPreferencesKey("sunnahEvents"), "tahajjud" to booleanPreferencesKey("sunnahTahajjud"),
        )
        val reminderOfferDone = booleanPreferencesKey("reminderOfferDone")
        val favDuas = stringSetPreferencesKey("favouriteDuas")
        val favSurahs = stringSetPreferencesKey("favouriteSurahs")
        val favAyahs = stringSetPreferencesKey("favouriteAyahs")
        val lastSurah = intPreferencesKey("lastReadSurah")
        val lastAyah = intPreferencesKey("lastReadAyah")
        val tasbih = stringPreferencesKey("tasbih")
        val tasbihLifetime = longPreferencesKey("tasbihLifetime")
        val onboarded = booleanPreferencesKey("onboarded")
        val fontScale = floatPreferencesKey("fontScale")
        val largeArabic = booleanPreferencesKey("largeArabic")
        val advancedUi = booleanPreferencesKey("advancedUi")
        val artMotion = stringPreferencesKey("artMotion")
        val paginated = booleanPreferencesKey("paginated")
    }

    private fun read(p: Preferences): AppSettings {
        val d = AppSettings()
        val lat = p[K.lat]
        val lng = p[K.lng]
        return AppSettings(
            theme = p[K.theme] ?: d.theme,
            arabicSize = p[K.arabicSize] ?: d.arabicSize,
            showTransliteration = p[K.translit] ?: d.showTransliteration,
            showTranslation = p[K.translation] ?: d.showTranslation,
            tajweed = p[K.tajweed] ?: d.tajweed,
            quranTranslation = p[K.quranTranslation] ?: d.quranTranslation,
            wordByWord = p[K.wordByWord] ?: d.wordByWord,
            reciter = p[K.reciter]?.takeIf { id -> QuranAudio.reciters.any { it.id == id } } ?: d.reciter,
            repeat = p[K.repeat]?.takeIf { it in listOf("off", "ayah", "surah") } ?: d.repeat,
            autoScroll = p[K.autoScroll] ?: d.autoScroll,
            skip = p[K.skip]?.takeIf { it in listOf("ayah", "surah") } ?: d.skip,
            method = p[K.method] ?: d.method,
            asr = p[K.asr] ?: d.asr,
            highLatitude = p[K.highLatitude] ?: d.highLatitude,
            hijriAdjust = p[K.hijriAdjust],
            place = if (lat != null && lng != null) Place(lat, lng, p[K.placeManual] == true) else null,
            remindersEnabled = p[K.reminders] ?: d.remindersEnabled,
            prayerReminders = p[K.prayerReminders] ?: d.prayerReminders,
            morningAdhkar = p[K.morning] ?: d.morningAdhkar,
            eveningAdhkar = p[K.evening] ?: d.eveningAdhkar,
            adhan = p[K.adhan] ?: d.adhan,
            sunnahMulk = p[K.sunnah.getValue("mulk")] ?: d.sunnahMulk,
            sunnahKahf = p[K.sunnah.getValue("kahf")] ?: d.sunnahKahf,
            sunnahSleep = p[K.sunnah.getValue("sleep")] ?: d.sunnahSleep,
            sunnahFasting = p[K.sunnah.getValue("fasting")] ?: d.sunnahFasting,
            sunnahEvents = p[K.sunnah.getValue("events")] ?: d.sunnahEvents,
            sunnahTahajjud = p[K.sunnah.getValue("tahajjud")] ?: d.sunnahTahajjud,
            reminderOfferDone = p[K.reminderOfferDone] ?: false,
            favouriteDuas = p[K.favDuas]?.mapNotNull { it.toIntOrNull() }?.toSet() ?: emptySet(),
            favouriteSurahs = p[K.favSurahs]?.mapNotNull { it.toIntOrNull() }?.toSet() ?: emptySet(),
            favouriteAyahs = p[K.favAyahs] ?: emptySet(),
            lastReadSurah = p[K.lastSurah],
            lastReadAyah = p[K.lastAyah] ?: 1,
            tasbihJson = p[K.tasbih] ?: "",
            tasbihLifetime = p[K.tasbihLifetime] ?: 0,
            onboarded = p[K.onboarded] ?: false,
            fontScale = p[K.fontScale] ?: d.fontScale,
            largeArabic = p[K.largeArabic] ?: d.largeArabic,
            advancedUi = p[K.advancedUi] ?: d.advancedUi,
            artMotion = p[K.artMotion]?.takeIf { it in listOf("optimized", "full", "still") } ?: d.artMotion,
            paginated = p[K.paginated] ?: d.paginated,
        )
    }

    // Read once up front (a few hundred bytes) so the first frame already has the right theme.
    private val initial = runBlocking { read(store.data.first()) }
    val state: StateFlow<AppSettings> = store.data.map(::read).stateIn(scope, SharingStarted.Eagerly, initial)
    val current: AppSettings get() = state.value

    private fun edit(block: (MutablePreferences) -> Unit) {
        scope.launch { store.edit { block(it) } }
    }

    suspend fun editNow(block: (MutablePreferences) -> Unit) {
        store.edit { block(it) }
    }

    fun setTheme(v: String) = edit { it[K.theme] = v }
    fun setFontScale(v: Float) = edit { it[K.fontScale] = v.coerceIn(0.82f, 1.9f) }
    fun setLargeArabic(v: Boolean) = edit { it[K.largeArabic] = v }
    fun setAdvancedUi(v: Boolean) = edit { it[K.advancedUi] = v }
    fun setArtMotion(v: String) = edit { it[K.artMotion] = v }
    fun setPaginated(v: Boolean) = edit { it[K.paginated] = v }
    fun setArabicSize(v: Float) = edit { it[K.arabicSize] = v.coerceIn(18f, 48f) }
    fun setShowTransliteration(v: Boolean) = edit { it[K.translit] = v }
    fun setShowTranslation(v: Boolean) = edit { it[K.translation] = v }
    fun setTajweed(v: Boolean) = edit { it[K.tajweed] = v }
    fun setQuranTranslation(v: Boolean) = edit { it[K.quranTranslation] = v }
    fun setWordByWord(v: Boolean) = edit { it[K.wordByWord] = v }
    fun setReciter(v: String) = edit { it[K.reciter] = v }
    fun setRepeat(v: String) = edit { it[K.repeat] = v }
    fun setAutoScroll(v: Boolean) = edit { it[K.autoScroll] = v }
    fun setSkip(v: String) = edit { it[K.skip] = v }
    fun setMethod(v: String) = edit { it[K.method] = v }
    fun setAsr(v: String) = edit { it[K.asr] = v }
    fun setHighLatitude(v: String) = edit { it[K.highLatitude] = v }
    fun setHijriAdjust(v: Int?) = edit { if (v == null) it.remove(K.hijriAdjust) else it[K.hijriAdjust] = v }
    suspend fun setPlace(v: Place) = editNow { it[K.lat] = v.latitude; it[K.lng] = v.longitude; it[K.placeManual] = v.manual }
    suspend fun setRemindersEnabled(v: Boolean) = editNow { it[K.reminders] = v }
    suspend fun setPrayerReminder(key: String, on: Boolean) = editNow {
        val now = it[K.prayerReminders] ?: AppSettings().prayerReminders
        it[K.prayerReminders] = if (on) now + key else now - key
    }
    suspend fun setMorningAdhkar(v: Boolean) = editNow { it[K.morning] = v }
    suspend fun setEveningAdhkar(v: Boolean) = editNow { it[K.evening] = v }
    suspend fun setAdhan(v: Boolean) = editNow { it[K.adhan] = v }
    suspend fun setSunnah(key: String, v: Boolean) = editNow { e -> K.sunnah[key]?.let { e[it] = v } }
    fun setReminderOfferDone() = edit { it[K.reminderOfferDone] = true }

    fun toggleFavouriteDua(id: Int) = edit {
        val now = it[K.favDuas] ?: emptySet()
        it[K.favDuas] = if (id.toString() in now) now - id.toString() else now + id.toString()
    }
    fun toggleFavouriteSurah(n: Int) = edit {
        val now = it[K.favSurahs] ?: emptySet()
        it[K.favSurahs] = if (n.toString() in now) now - n.toString() else now + n.toString()
    }
    fun toggleFavouriteAyah(surah: Int, ayah: Int) = edit {
        val key = "$surah:$ayah"
        val now = it[K.favAyahs] ?: emptySet()
        it[K.favAyahs] = if (key in now) now - key else now + key
    }
    fun setLastRead(surah: Int, ayah: Int) = edit { it[K.lastSurah] = surah; it[K.lastAyah] = ayah }
    fun setOnboarded() = edit { it[K.onboarded] = true }
    fun replayOnboarding() = edit { it[K.onboarded] = false }

    /** Brings in a PWA backup. Returns how many favourite duas matched this app's duas. */
    suspend fun importBackup(b: org.fortressofmuslim.core.BackupData, duaIdsByUid: Map<String, Int>): Int {
        val duaIds = b.favouriteDuaUids.mapNotNull { duaIdsByUid[it] }
        editNow { p ->
            if (duaIds.isNotEmpty()) p[K.favDuas] = (p[K.favDuas] ?: emptySet()) + duaIds.map { it.toString() }
            if (b.favouriteSurahs.isNotEmpty()) p[K.favSurahs] = (p[K.favSurahs] ?: emptySet()) + b.favouriteSurahs.map { it.toString() }
            if (b.favouriteAyahs.isNotEmpty()) p[K.favAyahs] = (p[K.favAyahs] ?: emptySet()) + b.favouriteAyahs
            b.method?.let { p[K.method] = it }
            b.asr?.let { p[K.asr] = it }
            b.highLatitude?.let { p[K.highLatitude] = it }
            if (b.latitude != null && b.longitude != null) { p[K.lat] = b.latitude!!; p[K.lng] = b.longitude!!; p[K.placeManual] = true }
            b.morningAdhkar?.let { p[K.morning] = it }
            b.eveningAdhkar?.let { p[K.evening] = it }
            b.lastRead?.let { (s, a) -> p[K.lastSurah] = s; p[K.lastAyah] = a }
            b.tajweed?.let { p[K.tajweed] = it }
            b.reciter?.let { p[K.reciter] = it }
            b.repeat?.let { p[K.repeat] = it }
            b.wordByWord?.let { p[K.wordByWord] = it }
            b.autoScroll?.let { p[K.autoScroll] = it }
            b.skip?.let { p[K.skip] = it }
            b.advancedUi?.let { p[K.advancedUi] = it }
            b.artMotion?.let { p[K.artMotion] = it }
            b.paginated?.let { p[K.paginated] = it }
            b.tasbihLifetime?.let { if (it > (p[K.tasbihLifetime] ?: 0)) p[K.tasbihLifetime] = it }
            if (b.darkMode == true && p[K.theme] == null) p[K.theme] = "dark"
        }
        return duaIds.size
    }

    fun setTasbih(json: String, lifetime: Long) = edit { it[K.tasbih] = json; it[K.tasbihLifetime] = lifetime }
}
