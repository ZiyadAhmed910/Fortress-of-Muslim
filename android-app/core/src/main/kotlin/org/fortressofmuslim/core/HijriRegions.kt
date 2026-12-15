package org.fortressofmuslim.core

// Port of the region defaults in pwa-website/js/hijri.js: where the month usually starts a day after
// Saudi Arabia. The calendar maths itself is Umm al-Qura from the platform (android.icu on the app).

data class HijriRegion(val id: String, val days: Int, val name: String, val note: String, val area: List<Pair<Double, Double>>, val zones: Map<String, String>)

/** [region] is the place's region whatever the source, [regionFrom] "location" or "timeZone". */
data class HijriAdjustment(
    val days: Int,
    val source: String,
    val regionName: String?,
    val region: HijriRegion? = null,
    val regionFrom: String? = null,
)

object HijriRegions {
    val months = listOf(
        "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani", "Jumada al-Ula", "Jumada al-Akhirah",
        "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhu al-Qa'dah", "Dhu al-Hijjah",
    )
    val adjustChoices = listOf(-2, -1, 0, 1, 2)
    private const val LATER = "The month there usually begins a day after Saudi Arabia, with a local moon sighting."

    private fun pts(vararg values: Double) = values.toList().chunked(2).map { it[0] to it[1] }

    val regions = listOf(
        HijriRegion(
            "arabia", 0, "Saudi Arabia and the Gulf", "Saudi Arabia and the Gulf follow the Umm al-Qura calendar.",
            pts(
                34.6, 29.5, 36.5, 29.4, 37.0, 31.5, 39.2, 32.2, 42.0, 31.1, 44.7, 29.2, 46.5, 29.1,
                47.7, 30.1, 48.8, 28.5, 50.4, 26.6, 51.7, 26.3, 52.2, 24.5, 54.5, 25.0, 55.5, 25.8,
                56.3, 26.5, 56.6, 25.5, 56.2, 24.0,
                55.2, 22.7, 55.0, 20.0, 52.0, 19.0, 53.1, 16.6, 52.2, 15.3, 48.0, 13.7, 45.0, 12.5,
                43.4, 12.4, 42.4, 15.6, 38.8, 21.5, 34.8, 28.0,
            ),
            mapOf(
                "Asia/Riyadh" to "Saudi Arabia", "Asia/Qatar" to "Qatar", "Asia/Bahrain" to "Bahrain",
                "Asia/Kuwait" to "Kuwait", "Asia/Dubai" to "the UAE", "Asia/Aden" to "Yemen",
            ),
        ),
        HijriRegion(
            "south-asia", -1, "South Asia", LATER,
            pts(
                61.6, 24.9, 62.4, 27.2, 60.9, 29.8, 66.3, 29.9, 67.9, 31.5, 69.3, 31.9, 70.5, 33.9,
                71.1, 34.9, 71.6, 36.4, 74.5, 37.0, 77.8, 35.5, 79.5, 32.5, 81.1, 30.2, 88.1, 27.9,
                92.0, 27.5, 97.0, 28.2, 95.1, 26.6, 94.6, 24.5, 93.3, 22.9, 92.6, 21.3, 92.3, 20.7,
                82.2, 5.5, 79.6, 5.5, 77.5, 7.5, 72.0, 15.0, 68.2, 23.5, 66.5, 24.3,
            ),
            mapOf(
                "Asia/Kolkata" to "India", "Asia/Calcutta" to "India", "Asia/Karachi" to "Pakistan",
                "Asia/Dhaka" to "Bangladesh", "Asia/Colombo" to "Sri Lanka", "Asia/Kathmandu" to "Nepal",
                "Asia/Katmandu" to "Nepal",
            ),
        ),
        HijriRegion(
            "morocco", -1, "Morocco", LATER,
            pts(
                -5.9, 35.9, -1.8, 35.1, -1.2, 32.1, -3.7, 30.9, -8.7, 28.3, -8.7, 27.3, -12.0, 23.4,
                -13.1, 21.3, -17.3, 21.4, -16.3, 24.0, -13.6, 27.7, -10.1, 29.8, -9.8, 32.3,
                -7.8, 33.9, -6.9, 34.4, -6.2, 35.9,
            ),
            mapOf("Africa/Casablanca" to "Morocco", "Africa/El_Aaiun" to "Morocco"),
        ),
    )

    /** Ray casting on (longitude, latitude). */
    fun inside(x: Double, y: Double, area: List<Pair<Double, Double>>): Boolean {
        var inside = false
        var j = area.size - 1
        for (i in area.indices) {
            val (xi, yi) = area[i]
            val (xj, yj) = area[j]
            if ((yi > y) != (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
            j = i
        }
        return inside
    }

    /** A location decides when there is one; otherwise the time zone. Returns region and display name. */
    fun regionFor(latitude: Double?, longitude: Double?, timeZone: String?): Pair<HijriRegion, String>? {
        if (latitude != null && longitude != null) {
            return regions.firstOrNull { inside(longitude, latitude, it.area) }?.let { it to it.name }
        }
        for (region in regions) region.zones[timeZone]?.let { return region to it }
        return null
    }

    /** [manual] is null for automatic. */
    fun resolve(manual: Int?, latitude: Double?, longitude: Double?, timeZone: String?): HijriAdjustment {
        val region = regionFor(latitude, longitude, timeZone)
        val from = if (latitude != null && longitude != null) "location" else "timeZone"
        if (manual != null && manual in adjustChoices) return HijriAdjustment(manual, "manual", region?.second, region?.first, region?.let { from })
        if (region != null) return HijriAdjustment(region.first.days, "region", region.second, region.first, from)
        return HijriAdjustment(0, "default", null)
    }
}
