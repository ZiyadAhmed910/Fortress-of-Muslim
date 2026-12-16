package org.fortressofmuslim.core

import java.time.LocalDate
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

// The same cases as pwa-website/test/prayer-times.test.js, so the two apps can't drift apart.
class PrayerTimesTest {
    private fun near(time: ClockTime?, hh: Int, mm: Int, tolerance: Int = 4) {
        assertNotNull(time)
        assertTrue(abs(time.totalMinutes - (hh * 60 + mm)) <= tolerance, "$time vs $hh:$mm")
    }

    private val makkah = 21.4225 to 39.8262
    private val oslo = 59.9139 to 10.7522
    private val tromso = 69.6492 to 18.9553
    private val midsummer = LocalDate.of(2026, 6, 21)

    @Test fun makkahTimesAreInOrder() {
        val t = PrayerTimes.compute(makkah.first, makkah.second, LocalDate.of(2026, 6, 15), 3.0, "ummalqura")
        near(t.dhuhr, 12, 26, 6)
        val order = listOf(t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha).map { it!!.totalMinutes }
        assertEquals(order.sorted(), order)
    }

    @Test fun londonInOrderAllYear() {
        for (month in 1..12) {
            val t = PrayerTimes.compute(51.5074, -0.1278, LocalDate.of(2026, month, 15), 0.0)
            val order = listOf(t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib).map { it!!.totalMinutes }
            assertEquals(order.sorted(), order, "month $month")
        }
    }

    @Test fun hanafiAsrIsLater() {
        val date = LocalDate.of(2026, 4, 10)
        val standard = PrayerTimes.compute(24.7136, 46.6753, date, 3.0, "ummalqura", "standard")
        val hanafi = PrayerTimes.compute(24.7136, 46.6753, date, 3.0, "ummalqura", "hanafi")
        assertTrue(hanafi.asr!!.totalMinutes > standard.asr!!.totalMinutes)
    }

    @Test fun nothingEstimatedAtNormalLatitude() {
        assertEquals(emptyList(), PrayerTimes.compute(makkah.first, makkah.second, LocalDate.of(2026, 6, 15), 3.0).estimated)
    }

    @Test fun osloWithoutRuleHasNoFajrOrIsha() {
        val t = PrayerTimes.compute(oslo.first, oslo.second, midsummer, 2.0, highLatitudeKey = "none")
        assertNull(t.fajr); assertNull(t.isha); assertEquals(emptyList(), t.estimated)
    }

    @Test fun osloRulesEstimate() {
        for (rule in listOf("angle", "seventh", "midnight")) {
            val t = PrayerTimes.compute(oslo.first, oslo.second, midsummer, 2.0, highLatitudeKey = rule)
            assertNotNull(t.fajr); assertNotNull(t.isha)
            assertEquals(listOf("fajr", "isha"), t.estimated)
            assertEquals(rule, t.highLatitudeRule)
        }
        fun offset(rule: String): Int {
            val t = PrayerTimes.compute(oslo.first, oslo.second, midsummer, 2.0, highLatitudeKey = rule)
            return (t.isha!!.totalMinutes - t.maghrib!!.totalMinutes + 1440) % 1440
        }
        assertTrue(offset("midnight") > offset("seventh"))
        assertTrue(offset("seventh") > 0)
    }

    @Test fun tromsoFallsBackToNearestLatitude() {
        for (date in listOf(LocalDate.of(2026, 6, 21), LocalDate.of(2026, 12, 21))) {
            val t = PrayerTimes.compute(tromso.first, tromso.second, date, 2.0)
            t.list().forEach { (key, _, time) -> assertNotNull(time, "$key on $date") }
            assertEquals(6, t.estimated.size)
        }
    }

    @Test fun qiblaBearings() {
        listOf(
            Triple(51.5074, -0.1278, 118.9), Triple(40.7128, -74.0060, 58.5),
            Triple(-6.2088, 106.8456, 295.1), Triple(-33.9249, 18.4241, 23.4),
        ).forEach { (lat, lng, expected) -> assertTrue(abs(PrayerTimes.qiblaBearing(lat, lng) - expected) < 0.6, "$lat,$lng") }
    }

    @Test fun helpers() {
        assertEquals("N", PrayerTimes.compassLabel(0.0))
        assertEquals("E", PrayerTimes.compassLabel(90.0))
        assertEquals("S", PrayerTimes.compassLabel(180.0))
        assertEquals("N", PrayerTimes.compassLabel(359.0))
        assertEquals("12:05 AM", ClockTime(0, 5, 0.0).format12())
        assertEquals("12:00 PM", ClockTime(12, 0, 0.0).format12())
        assertEquals("5:09 PM", ClockTime(17, 9, 0.0).format12())
        val t = PrayerTimes.compute(makkah.first, makkah.second, LocalDate.of(2026, 6, 15), 3.0)
        assertTrue(PrayerTimes.next(t, 5.5)!!.key != "sunrise")
        assertEquals("fajr", PrayerTimes.next(t, 23 + 59 / 60.0)!!.key)
    }
}
