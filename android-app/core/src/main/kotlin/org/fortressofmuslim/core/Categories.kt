package org.fortressofmuslim.core

import java.text.Normalizer

/** Labels for the curated categories and moods in duas.json. Membership comes from the data, as in the PWA. */
data class Group(val key: String, val label: String, val description: String)

object Categories {
    val categories = listOf(
        Group("all", "All", "Complete dua library"),
        Group("morning", "Morning", "Morning and waking remembrances"),
        Group("evening", "Evening", "Evening remembrances"),
        Group("sleep", "Sleep", "Before sleep and night protection"),
        Group("salah", "Salah", "Prayer, mosque, and ablution"),
        Group("travel", "Travel", "Travel, pilgrimage, and journeys"),
        Group("protection", "Protection", "Seeking refuge from harm, fear, and evil"),
        Group("ruqyah", "Ruqyah", "Recitation over a person for protection or cure"),
        Group("other", "Other", "Everything else in the collection"),
    )
    val moods = listOf(
        Group("anxious", "Anxious", "Duas for worry, distress, and difficult moments"),
        Group("afraid", "Afraid", "Duas for fear, danger, and seeking refuge"),
        Group("sad", "Sad", "Duas for grief, sorrow, and hardship"),
        Group("grateful", "Grateful", "Duas for praise, thanks, and gratitude"),
        Group("protection", "Protection", "Duas for protection from harm and evil"),
    )

    fun categoryLabel(key: String): String = categories.firstOrNull { it.key == key }?.label
        ?: moods.firstOrNull { it.key == key }?.label ?: "All Duas"

    /** Curated categories, with anything uncategorised browsable under Other. */
    fun categoriesOf(dua: Dua): List<String> = listOf("all") + dua.categories.ifEmpty { listOf("other") }

    fun inCategory(dua: Dua, key: String): Boolean = key == "all" || key in categoriesOf(dua)

    fun inMood(dua: Dua, key: String): Boolean = key in dua.moods
}

object Search {
    private val marks = Regex("[\\p{M}\\p{Lm}`'\u2018\u2019\u0621]")

    /** The blessing after the Prophet's name and the numbers of the verses stand between words people type together. */
    private val between = Regex("\uFDFA|[\uFD3E\uFD3F]\\s*\\p{N}+\\s*[\uFD3E\uFD3F]")
    private val others = Regex("[^\\p{L}\\p{N}]+")
    private val letters = mapOf('\u0671' to '\u0627', '\u0649' to '\u064a', '\u06cc' to '\u064a', '\u0629' to '\u0647', '\u06a9' to '\u0643')

    /**
     * What a search compares, as on the website (js/categories.js normalizeSearch): no accents or Arabic
     * vowel marks, one kind of alif, ya and ta marbuta, and punctuation only as a space between words.
     */
    fun normalize(value: String): String =
        Normalizer.normalize(value.replace(between, " ").lowercase(), Normalizer.Form.NFKD).replace(marks, "")
            .map { letters[it] ?: it }.joinToString("").replace("سماوات", "سموات").replace(others, " ").trim()

    /** Whether a dua's text has what was typed (both normalised), also when words are joined or split: alhamdu lillah. */
    fun matches(text: String, query: String): Boolean =
        query in text || (query.length > 7 && query.replace(" ", "") in text.replace(" ", ""))

    /** A count is written "3 times"; people also search for it in words. */
    private val numbers = mapOf(3 to "three", 4 to "four", 7 to "seven", 10 to "ten", 33 to "thirty three", 34 to "thirty four", 100 to "one hundred")

    private fun words(part: List<DuaSegment>): String =
        part.joinToString(" ") { seg -> listOfNotNull(seg.text, seg.arabic, seg.label, numbers[seg.times]?.plus(" times")).joinToString(" ") }

    /** The part to open for what was typed (normalised): the first that has it, or the first of all when the title does. */
    fun matchingPart(dua: Dua, query: String): Int =
        if (query.isEmpty() || query in normalize(dua.title)) 0
        else dua.parts.indexOfFirst { matches(normalize(words(it)), query) }.coerceAtLeast(0)

    fun duaText(dua: Dua): String = normalize(
        buildString {
            append(dua.title).append(' ').append(dua.titleArabic).append(' ').append(dua.id).append(' ')
            Categories.categoriesOf(dua).forEach { append(it).append(' ') }
            dua.moods.forEach { append(it).append(' ') }
            dua.tags.forEach { append(it).append(' ') }
            dua.parts.flatten().forEach { seg -> listOfNotNull(seg.text, seg.arabic, seg.label, numbers[seg.times]?.plus(" times")).forEach { append(it).append(' ') } }
        },
    )

    /**
     * Duas matching every word of the query, title matches first. An index (uid -> normalised text)
     * is built once by the caller so typing doesn't re-normalise the whole library per keystroke.
     */
    fun duas(all: List<Dua>, index: Map<String, String>, query: String): List<Dua> {
        val terms = normalize(query).split(' ').filter { it.isNotBlank() }
        if (terms.isEmpty()) return all
        return all.filter { dua -> val text = index[dua.uid] ?: duaText(dua); terms.all { it in text } }
            .sortedByDescending { dua -> terms.count { normalize(dua.title).contains(it) } }
    }

    /** Surahs by number, simple name or English name. */
    fun surahs(all: List<SurahInfo>, query: String): List<SurahInfo> {
        val q = normalize(query).replace("-", " ").replace("'", "")
        if (q.isBlank()) return all
        q.toIntOrNull()?.let { n -> return all.filter { it.number == n } }
        return all.filter {
            normalize(it.nameSimple).replace("-", " ").replace("'", "").contains(q) ||
                normalize(it.nameEnglish).contains(q) || normalize(it.nameArabic).contains(q)
        }
    }
}
