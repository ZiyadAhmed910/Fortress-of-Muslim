package org.fortressofmuslim.core

/**
 * How one reading of a dua is laid out: the website's js/dua-layout.js. A reading is a list of pieces
 * in the order they are shown, and each says what it is (docs/dua-data.md in the repository).
 */
object DuaLayout {
    private const val ORIGIN = "https://fortressofmuslim.org"
    val labels = mapOf("note" to "Note", "virtue" to "The reward")

    /** Whether a reading has words to recite, or only says what to do or what a deed is worth. */
    fun recited(role: String) = role != "instruction" && role != "virtue"

    /** "Then say:" and the like only join two blocks. Anything longer explains something. */
    fun isLeadIn(seg: DuaSegment) = seg.kind == "context" && seg.text.length <= 44 && seg.text.endsWith(":")

    /** The pieces in display order: with nothing to recite, the meaning leads. */
    fun ordered(part: List<DuaSegment>, role: String): List<DuaSegment> {
        if (recited(role)) return part
        val first = part.indexOfFirst { it.kind == "arabic" }
        val meaning = part.indexOfFirst { it.kind == "translation" }
        if (first < 0 || meaning < first) return part
        return part.toMutableList().apply { add(first, removeAt(meaning)) }
    }

    fun linkPath(seg: DuaSegment) = if (seg.dua != null) "/hisn/chapter${seg.dua}" else "/quran/${seg.surah}/${seg.from ?: 1}"

    /** One reading as plain text, for Share and Copy. */
    fun text(part: List<DuaSegment>, role: String): String = ordered(part, role).joinToString("\n") { seg ->
        val arabic = seg.arabic?.takeIf { seg.kind != "count" }?.let { "\n$it" }.orEmpty()
        when (seg.kind) {
            "heading" -> "\n${seg.text}"
            "count" -> "(${seg.text})"
            "note", "virtue" -> "${seg.label ?: labels[seg.kind]}: ${seg.text}$arabic"
            "link" -> "${seg.text}: $ORIGIN${linkPath(seg)}"
            else -> seg.text + arabic
        }
    }.trim()
}
