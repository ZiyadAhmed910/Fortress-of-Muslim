package org.fortressofmuslim.core

import java.time.LocalDate
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.roundToInt
import kotlin.math.sign
import kotlin.math.sin
import kotlin.math.tan

// A direct port of pwa-website/js/prayer-times.js, so both apps give the same minute for the same
// place and day. Meeus' low-precision solar position, then the hour-angle formula for each prayer's
// sun altitude. The tests in :core check it against the PWA's own expectations.

data class CalculationMethod(val key: String, val label: String, val fajrAngle: Double, val ishaAngle: Double? = null, val ishaMinutesAfterMaghrib: Int? = null)

data class AsrMethod(val key: String, val label: String, val shadowFactor: Int)

data class ClockTime(val hours: Int, val minutes: Int, val decimalHours: Double) {
    val totalMinutes get() = hours * 60 + minutes
    fun format12(): String {
        val period = if (hours >= 12) "PM" else "AM"
        val h = if (hours % 12 == 0) 12 else hours % 12
        return "$h:${minutes.toString().padStart(2, '0')} $period"
    }
}

data class DayTimes(
    val fajr: ClockTime?,
    val sunrise: ClockTime?,
    val dhuhr: ClockTime?,
    val asr: ClockTime?,
    val maghrib: ClockTime?,
    val isha: ClockTime?,
    val estimated: List<String>,
    val highLatitudeRule: String,
) {
    fun list(): List<Triple<String, String, ClockTime?>> = listOf(
        Triple("fajr", "Fajr", fajr), Triple("sunrise", "Sunrise", sunrise), Triple("dhuhr", "Dhuhr", dhuhr),
        Triple("asr", "Asr", asr), Triple("maghrib", "Maghrib", maghrib), Triple("isha", "Isha", isha),
    )

    /** The five prayers, without sunrise. */
    fun prayers() = list().filter { it.first != "sunrise" }
}

data class NextPrayer(val key: String, val label: String, val time: ClockTime, val minutesUntil: Int, val isTomorrow: Boolean)

object PrayerTimes {
    val methods = listOf(
        CalculationMethod("mwl", "Muslim World League", 18.0, ishaAngle = 17.0),
        CalculationMethod("isna", "Islamic Society of North America", 15.0, ishaAngle = 15.0),
        CalculationMethod("egyptian", "Egyptian General Authority", 19.5, ishaAngle = 17.5),
        CalculationMethod("karachi", "University of Islamic Sciences, Karachi", 18.0, ishaAngle = 18.0),
        CalculationMethod("ummalqura", "Umm al-Qura, Makkah", 18.5, ishaMinutesAfterMaghrib = 90),
    )
    val asrMethods = listOf(
        AsrMethod("standard", "Standard (Shafi, Maliki, Hanbali)", 1),
        AsrMethod("hanafi", "Hanafi", 2),
    )
    /** Key to label, in the order the PWA offers them. */
    val highLatitudeRules = listOf(
        "angle" to "Angle-based (recommended)",
        "seventh" to "One-seventh of the night",
        "midnight" to "Middle of the night",
        "none" to "None (leave blank)",
    )
    const val DEFAULT_METHOD = "mwl"
    const val DEFAULT_ASR = "standard"
    const val DEFAULT_HIGH_LATITUDE = "angle"

    private const val KAABA_LAT = 21.4225
    private const val KAABA_LNG = 39.8262
    private const val SUNRISE_SUNSET_ANGLE = 0.833
    private const val NEAREST_LATITUDE = 48.0

    private fun rad(d: Double) = d * PI / 180
    private fun deg(r: Double) = r * 180 / PI
    private fun sinD(d: Double) = sin(rad(d))
    private fun cosD(d: Double) = cos(rad(d))
    private fun tanD(d: Double) = tan(rad(d))

    private fun fixRange(value: Double, range: Double): Double {
        val wrapped = value - range * floor(value / range)
        return if (wrapped < 0) wrapped + range else wrapped
    }

    private fun julianDay(year: Int, month: Int, day: Int): Double {
        var y = year
        var m = month
        if (m <= 2) { y -= 1; m += 12 }
        val a = floor(y / 100.0)
        val b = 2 - a + floor(a / 4)
        return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524.5
    }

    private data class Sun(val declination: Double, val equationOfTime: Double)

    private fun sunPosition(jd: Double): Sun {
        val d = jd - 2451545.0
        val g = fixRange(357.529 + 0.98560028 * d, 360.0)
        val q = fixRange(280.459 + 0.98564736 * d, 360.0)
        val l = fixRange(q + 1.915 * sinD(g) + 0.02 * sinD(2 * g), 360.0)
        val e = 23.439 - 0.00000036 * d
        val declination = deg(asin(sinD(e) * sinD(l)))
        val rightAscension = fixRange(deg(atan2(cosD(e) * sinD(l), cosD(l))) / 15, 24.0)
        var eqt = fixRange(q, 360.0) / 15 - rightAscension
        if (eqt > 12) eqt -= 24
        if (eqt < -12) eqt += 24
        return Sun(declination, eqt)
    }

    private fun hourAngle(latitude: Double, declination: Double, altitude: Double): Double? {
        val cosH = (sinD(altitude) - sinD(latitude) * sinD(declination)) / (cosD(latitude) * cosD(declination))
        if (cosH > 1 || cosH < -1) return null
        return deg(acos(cosH)) / 15
    }

    /** The sun's altitude and hour angle at a clock time, as prayer-times.js solarPosition gives them for the sky. */
    data class SolarPosition(val altitude: Double, val hourAngle: Double, val horizonHourAngle: Double?)

    fun solarPosition(latitude: Double, longitude: Double, year: Int, month: Int, day: Int, clockHours: Double, offsetHours: Double): SolarPosition {
        val sun = sunPosition(julianDay(year, month, day))
        val solarNoon = 12 - sun.equationOfTime / 60 - longitude / 15 + offsetHours
        val hour = (clockHours - solarNoon) * 15
        val sinAltitude = sinD(latitude) * sinD(sun.declination) + cosD(latitude) * cosD(sun.declination) * cosD(hour)
        val altitude = deg(asin(sinAltitude.coerceIn(-1.0, 1.0)))
        val horizon = hourAngle(latitude, sun.declination, -SUNRISE_SUNSET_ANGLE)
        return SolarPosition(altitude, hour, horizon?.let { it * 15 })
    }

    private fun asrAltitude(latitude: Double, declination: Double, shadowFactor: Int): Double =
        deg(atan(1 / (shadowFactor + tanD(abs(latitude - declination)))))

    private fun solarTime(h: Double?, longitude: Double, eqt: Double, sign: Int): Double? =
        h?.let { 12 - eqt / 60 - longitude / 15 + sign * it }

    private fun clock(decimal: Double?, offset: Double): ClockTime? {
        if (decimal == null) return null
        val adjusted = fixRange(decimal + offset, 24.0)
        val total = (adjusted * 60).roundToInt()
        return ClockTime((total / 60) % 24, total % 60, adjusted)
    }

    private fun portion(rule: String, night: Double, angle: Double): Double = when (rule) {
        "angle" -> angle / 60 * night
        "seventh" -> night / 7
        "midnight" -> night / 2
        else -> 0.0
    }

    /** [offsetHours] is the UTC offset to show clock times in, for that day. */
    fun compute(
        latitude: Double,
        longitude: Double,
        date: LocalDate,
        offsetHours: Double,
        methodKey: String = DEFAULT_METHOD,
        asrKey: String = DEFAULT_ASR,
        highLatitudeKey: String = DEFAULT_HIGH_LATITUDE,
    ): DayTimes {
        val method = methods.firstOrNull { it.key == methodKey } ?: methods.first()
        val asr = asrMethods.firstOrNull { it.key == asrKey } ?: asrMethods.first()
        val rule = highLatitudeRules.firstOrNull { it.first == highLatitudeKey }?.first ?: DEFAULT_HIGH_LATITUDE
        val (declination, eqt) = sunPosition(julianDay(date.year, date.monthValue, date.dayOfMonth))

        val fajrH = hourAngle(latitude, declination, -method.fajrAngle)
        val sunriseH = hourAngle(latitude, declination, -SUNRISE_SUNSET_ANGLE)
        val asrH = hourAngle(latitude, declination, asrAltitude(latitude, declination, asr.shadowFactor))
        val maghribH = hourAngle(latitude, declination, -SUNRISE_SUNSET_ANGLE)

        val dhuhr = 12 - eqt / 60 - longitude / 15
        val maghrib = solarTime(maghribH, longitude, eqt, 1)
        val sunrise = solarTime(sunriseH, longitude, eqt, -1)
        var fajr = solarTime(fajrH, longitude, eqt, -1)
        var isha: Double? = if (method.ishaMinutesAfterMaghrib != null && maghrib != null) {
            maghrib + method.ishaMinutesAfterMaghrib / 60.0
        } else {
            solarTime(hourAngle(latitude, declination, -(method.ishaAngle ?: 17.0)), longitude, eqt, 1)
        }

        if (rule != "none" && (maghrib == null || sunrise == null) && abs(latitude) > NEAREST_LATITUDE) {
            val nearest = compute(sign(latitude) * NEAREST_LATITUDE, longitude, date, offsetHours, methodKey, asrKey, highLatitudeKey)
            return nearest.copy(estimated = listOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"), highLatitudeRule = rule)
        }

        val estimated = ArrayList<String>()
        if (rule != "none" && maghrib != null && sunrise != null) {
            val night = fixRange(sunrise - maghrib, 24.0)
            if (fajr == null) {
                fajr = fixRange(sunrise - portion(rule, night, method.fajrAngle), 24.0); estimated += "fajr"
            }
            if (isha == null) {
                isha = fixRange(maghrib + portion(rule, night, method.ishaAngle ?: 17.0), 24.0); estimated += "isha"
            }
        }

        return DayTimes(
            fajr = clock(fajr, offsetHours),
            sunrise = clock(sunrise, offsetHours),
            dhuhr = clock(dhuhr, offsetHours),
            asr = clock(solarTime(asrH, longitude, eqt, 1), offsetHours),
            maghrib = clock(maghrib, offsetHours),
            isha = clock(isha, offsetHours),
            estimated = estimated,
            highLatitudeRule = rule,
        )
    }

    /** The next of the five prayers after [nowHours] (local decimal hours), wrapping to tomorrow's Fajr. */
    fun next(times: DayTimes, nowHours: Double): NextPrayer? {
        val candidates = times.prayers().mapNotNull { (key, label, time) -> time?.let { Triple(key, label, it) } }
        candidates.firstOrNull { it.third.decimalHours > nowHours }?.let { (key, label, time) ->
            return NextPrayer(key, label, time, ((time.decimalHours - nowHours) * 60).roundToInt(), false)
        }
        val (key, label, time) = candidates.firstOrNull() ?: return null
        return NextPrayer(key, label, time, ((24 - nowHours + time.decimalHours) * 60).roundToInt(), true)
    }

    /** Initial great-circle bearing to the Kaaba, degrees clockwise from true north. */
    fun qiblaBearing(latitude: Double, longitude: Double): Double {
        val dLng = KAABA_LNG - longitude
        val y = sinD(dLng) * cosD(KAABA_LAT)
        val x = cosD(latitude) * sinD(KAABA_LAT) - sinD(latitude) * cosD(KAABA_LAT) * cosD(dLng)
        return fixRange(deg(atan2(y, x)), 360.0)
    }

    fun compassLabel(bearing: Double): String {
        val names = listOf("N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW")
        return names[(bearing / 22.5).roundToInt() % 16]
    }
}
