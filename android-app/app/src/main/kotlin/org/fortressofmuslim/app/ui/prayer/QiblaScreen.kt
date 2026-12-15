package org.fortressofmuslim.app.ui.prayer

import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.delay
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.TextButton
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WorshipPageBottom
import org.fortressofmuslim.app.ui.web.WorshipSubnav
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.core.PrayerTimes
import kotlin.math.abs
import kotlin.math.roundToInt

private const val COMPASS_ACTIVE_NOTE = "Live compass active -- the needle points toward the Qibla as you turn. Works held flat like a compass, or stood up in front of you. It reads the magnetic compass, so nearby metal or magnets can pull it off; if it looks wrong, step away from metal and recalibrate the phone compass (usually a figure-8 motion) in its system settings."
private const val COMPASS_START_NOTE = "Tap \"Use live compass\" to point the needle in real time as you turn."
private const val COMPASS_NONE_NOTE = "This device does not support a live compass -- the bearing above is measured clockwise from true north."
private const val COMPASS_SILENT_NOTE = "No compass readings arrived. The phone's compass sensor may be switched off or missing. The bearing above is still correct, measured clockwise from true north."

/** The website's Qibla tab: the location row, then .qibla-card with the bearing and the live compass. */
@Composable
fun QiblaScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val place = s.place
    WebLazyPage(
        Bar("Qibla Direction", "The way to the Kaaba from where you are - works offline"),
        bottom = WorshipPageBottom,
        overlay = { WorshipSubnav("qibla", nav) },
    ) {
        item(key = "mode") { ModeSwitch("worship") }
        item(key = "home") {
            Column(Modifier.widthIn(max = 46.rd).fillMaxWidth().padding(top = 0.2.rd, bottom = 1.5.rd)) {
                LocationSection(place)
                if (place != null) QiblaCard(place.latitude, place.longitude)
            }
        }
    }
}

@Composable
private fun QiblaCard(latitude: Double, longitude: Double) {
    val p = LocalPwa.current
    val context = LocalContext.current
    val bearing = PrayerTimes.qiblaBearing(latitude, longitude)
    val sensors = remember { context.getSystemService(SensorManager::class.java) }
    val sensor = remember { sensors?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) }
    var active by remember { mutableStateOf(false) }
    var sawReading by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf<String?>(null) }
    var heading by remember { mutableFloatStateOf(0f) }
    var lowAccuracy by remember { mutableStateOf(false) }
    // Facing the Qibla: within 5° counts as on it, and it takes 10° to leave, so a steady hand
    // doesn't buzz on and off at the edge.
    val off = ((bearing.toFloat() - heading + 540f) % 360f) - 180f
    var facing by remember { mutableStateOf(false) }
    val nowFacing = active && sawReading && if (facing) abs(off) <= 10f else abs(off) <= 5f
    if (nowFacing != facing) facing = nowFacing
    LaunchedEffect(facing) { if (facing) buzz(context) }
    val view = LocalView.current
    if (active) DisposableEffect(Unit) {
        view.keepScreenOn = true
        onDispose { view.keepScreenOn = false }
    }

    if (active && sensors != null && sensor != null) {
        DisposableEffect(latitude, longitude) {
            val declination = GeomagneticField(latitude.toFloat(), longitude.toFloat(), 0f, System.currentTimeMillis()).declination
            val matrix = FloatArray(9)
            val orientation = FloatArray(3)
            val listener = object : SensorEventListener {
                override fun onSensorChanged(event: SensorEvent) {
                    sawReading = true
                    SensorManager.getRotationMatrixFromVector(matrix, event.values)
                    SensorManager.getOrientation(matrix, orientation)
                    val azimuth = (Math.toDegrees(orientation[0].toDouble()).toFloat() + declination + 360f) % 360f
                    // Smoothed the short way round, as the website's applyHeading does.
                    var delta = azimuth - heading
                    if (delta > 180) delta -= 360 else if (delta < -180) delta += 360
                    heading += delta * 0.2f
                }
                override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
                    lowAccuracy = accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE || accuracy == SensorManager.SENSOR_STATUS_ACCURACY_LOW
                }
            }
            sensors.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_UI)
            onDispose { sensors.unregisterListener(listener) }
        }
        // The website's watchdog: no reading in 2.5 seconds means the compass is not delivering.
        LaunchedEffect(Unit) {
            delay(2_500)
            if (!sawReading) { active = false; failed = COMPASS_SILENT_NOTE }
        }
    }

    Column(
        Modifier.fillMaxWidth().box(0.7.rd, p.paperStrong).padding(1.rd),
        verticalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            T("Qibla direction", 1.rsp, p.ink, Modifier.weight(1f), weight = 700)
            T("${bearing.roundToInt()}° ${PrayerTimes.compassLabel(bearing)}", 1.2.rsp, p.accentStrong, weight = 800)
        }
        if (sensor != null && !active) {
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                TextButton(if (failed != null) "Try the live compass again" else "Use live compass", { failed = null; sawReading = false; active = true }, 1.rsp)
            }
        }
        if (active) Compass(bearing.toFloat(), heading, facing)
        if (active && sawReading) {
            T(
                if (facing) "You are facing the Qibla." else if (off > 0) "Turn right ${abs(off).roundToInt()}°" else "Turn left ${abs(off).roundToInt()}°",
                1.rsp, if (facing) p.accentStrong else p.ink, Modifier.fillMaxWidth(), weight = 700, align = TextAlign.Center,
            )
        }
        if (active && lowAccuracy) T(
            "The compass needs calibrating: move your phone in a figure of eight a few times, away from metal and magnets.",
            0.78.rsp, p.muted, lineHeight = 1.4,
        )
        T(
            when {
                sensor == null -> COMPASS_NONE_NOTE
                failed != null -> failed!!
                active -> COMPASS_ACTIVE_NOTE
                else -> COMPASS_START_NOTE
            },
            0.78.rsp, p.muted, lineHeight = 1.4,
        )
    }
}

/** .qibla-compass: the ring turns against the phone's heading, the needle holds the bearing. */
@Composable
private fun Compass(bearing: Float, heading: Float, facing: Boolean = false) {
    val p = LocalPwa.current
    val ring by animateFloatAsState(-heading, tween(150, easing = LinearEasing), label = "ring")
    Box(Modifier.fillMaxWidth().padding(vertical = 0.6.rd), contentAlignment = Alignment.Center) {
        Box(
            Modifier.size(9.rd).rotate(ring).clip(CircleShape)
                .background(if (facing) mix(p.accent, 0.14f) else p.paper)
                .border(2.dp, if (facing) p.accentStrong else p.line, CircleShape),
        ) {
            T("N", 0.72.rsp, p.muted, Modifier.align(Alignment.TopCenter).padding(top = 0.35.rd), weight = 800)
            Box(
                Modifier.align(Alignment.Center)
                    .offset(y = -(1.8.rd))
                    .size(0.22.rd, 3.6.rd)
                    .graphicsLayer { transformOrigin = TransformOrigin(0.5f, 1f); rotationZ = bearing }
                    .clip(RoundedCornerShape(50))
                    .background(Brush.verticalGradient(listOf(p.accentStrong, Color.Transparent))),
            )
        }
    }
}

/** One firm tick when the phone turns onto the Qibla. */
private fun buzz(context: android.content.Context) {
    val vibrator = if (android.os.Build.VERSION.SDK_INT >= 31) {
        context.getSystemService(android.os.VibratorManager::class.java)?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(android.os.Vibrator::class.java)
    } ?: return
    if (!vibrator.hasVibrator()) return
    runCatching {
        if (android.os.Build.VERSION.SDK_INT >= 29) vibrator.vibrate(android.os.VibrationEffect.createPredefined(android.os.VibrationEffect.EFFECT_HEAVY_CLICK))
        else vibrator.vibrate(android.os.VibrationEffect.createOneShot(60, android.os.VibrationEffect.DEFAULT_AMPLITUDE))
    }
}
