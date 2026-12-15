package org.fortressofmuslim.core

/** One run of the tajweed text: plain text when [rule] is null, otherwise the rule it is coloured by. */
data class TajweedRun(val text: String, val rule: String?)

/**
 * Turns the `tj` field (Arabic with `<tajweed class=rule>…</tajweed>` tags and a trailing
 * `<span class=end>N</span>` ayah number) into coloured runs. The end marker is dropped: the reader
 * draws its own ayah number.
 */
object Tajweed {
    private val token = Regex("<tajweed class=([a-z_]+)>|</tajweed>|<span class=end>.*?</span>|<[^>]+>")

    /** Tags can nest (a silent letter inside a madd); the innermost rule colours the text. */
    fun parse(tj: String): List<TajweedRun> {
        val runs = ArrayList<TajweedRun>()
        val stack = ArrayDeque<String>()
        var last = 0
        for (match in token.findAll(tj)) {
            if (match.range.first > last) runs += TajweedRun(tj.substring(last, match.range.first), stack.lastOrNull())
            val value = match.value
            when {
                match.groups[1] != null -> stack.addLast(match.groups[1]!!.value)
                value == "</tajweed>" -> stack.removeLastOrNull()
            }
            last = match.range.last + 1
        }
        if (last < tj.length) runs += TajweedRun(tj.substring(last), stack.lastOrNull())
        // One ayah in the upstream markup (32:3) has a broken opening tag that leaves a bare '>' in
        // the text; no Arabic letter is an angle bracket, so any left over is dropped.
        runs.replaceAll { TajweedRun(it.text.replace("<", "").replace(">", ""), it.rule) }
        runs.removeAll { it.text.isEmpty() }
        // Merge neighbouring plain runs and trim the space the end marker leaves behind.
        val merged = ArrayList<TajweedRun>()
        for (run in runs) {
            val previous = merged.lastOrNull()
            if (previous != null && previous.rule == run.rule) merged[merged.lastIndex] = TajweedRun(previous.text + run.text, run.rule)
            else merged += run
        }
        if (merged.isNotEmpty() && merged.last().rule == null) {
            val trimmed = merged.last().text.trimEnd()
            if (trimmed.isEmpty()) merged.removeAt(merged.lastIndex) else merged[merged.lastIndex] = TajweedRun(trimmed, null)
        }
        return merged
    }

    /** Colours from the PWA stylesheet (css/online.css), as 0xRRGGBB: light theme, dark theme. */
    val colors: Map<String, Pair<Long, Long>> = buildMap {
        fun set(color: Pair<Long, Long>, vararg rules: String) = rules.forEach { put(it, color) }
        set(0xe2211cL to 0xff6b66L, "madda_necessary", "madda_obligatory")
        set(0xcc7a00L to 0xf0a23cL, "madda_permissible")
        set(0xe08a1eL to 0xf5b45cL, "madda_normal")
        set(0x1f8a3cL to 0x4fce74L, "ghunnah", "idgham_ghunnah")
        set(0x1f7a8aL to 0x4fc2ceL, "ikhafa", "ikhafa_shafawi")
        set(0x2a63b8L to 0x6f9deaL, "idgham_shafawi", "idgham_wo_ghunnah", "idgham_mutajanisayn", "idgham_mutaqaribayn")
        set(0x7a3fb8L to 0xb58beaL, "iqlab")
        set(0xb8365fL to 0xef7099L, "qalaqah")
        set(0x9a9384L to 0x7e786cL, "ham_wasl", "laam_shamsiyah", "slnt")
    }

    val legend = listOf(
        "madda_obligatory" to "Obligatory / necessary madd",
        "madda_permissible" to "Permissible madd",
        "madda_normal" to "Natural madd",
        "ghunnah" to "Ghunnah",
        "ikhafa" to "Ikhfa",
        "idgham_wo_ghunnah" to "Idgham",
        "iqlab" to "Iqlab",
        "qalaqah" to "Qalqalah",
        "ham_wasl" to "Silent / hamzat al-wasl",
    )
}

/** Eastern Arabic numerals for ayah markers. */
fun arabicNumber(value: Int): String = value.toString().map { c -> if (c in '0'..'9') '٠' + (c - '0') else c }.joinToString("")
