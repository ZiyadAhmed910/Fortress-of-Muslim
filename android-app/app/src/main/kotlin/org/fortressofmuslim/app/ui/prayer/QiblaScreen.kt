package org.fortressofmuslim.app.ui.prayer

import org.fortressofmuslim.app.ui.components.WorshipNav
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.core.PrayerTimes
import kotlin.math.abs
import kotlin.math.roundToInt

@Composable
fun QiblaScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val context = LocalContext.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val place = s.place
    var heading by remember { mutableFloatStateOf(0f) }
    var hasSensor by remember { mutableStateOf(true) }
    var accuracy by remember { mutableStateOf(SensorManager.SENSOR_STATUS_ACCURACY_HIGH) }

    DisposableEffect(place) {
        val sm = context.getSystemService(SensorManager::class.java)
        val sensor = sm?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (sensor == null) { hasSensor = false; return@DisposableEffect onDispose {} }
        val declination = place?.let { GeomagneticField(it.latitude.toFloat(), it.longitude.toFloat(), 0f, System.currentTimeMillis()).declination } ?: 0f
        val matrix = FloatArray(9)
        val orientation = FloatArray(3)
        val listener = object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                SensorManager.getRotationMatrixFromVector(matrix, event.values)
                SensorManager.getOrientation(matrix, orientation)
                val azimuth = (Math.toDegrees(orientation[0].toDouble()).toFloat() + declination + 360f) % 360f
                // Smooth out jitter, taking the short way round.
                var delta = azimuth - heading
                if (delta > 180) delta -= 360 else if (delta < -180) delta += 360
                heading = (heading + delta * 0.15f + 360f) % 360f
            }
            override fun onAccuracyChanged(sensor: Sensor, value: Int) { accuracy = value }
        }
        sm.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_UI)
        onDispose { sm.unregisterListener(listener) }
    }

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().padding(bottom = FloatingNavClearance)) {
            AppBar("Qibla")
            ModeSwitch("prayer")
            if (place == null) {
                Text("Set your location on the Prayer screen first.", modifier = Modifier.padding(24.dp))
                return@Column
            }
            val bearing = PrayerTimes.qiblaBearing(place.latitude, place.longitude).toFloat()
            val turn = ((bearing - heading + 540f) % 360f) - 180f
            val aligned = hasSensor && abs(turn) < 5
            val primary = MaterialTheme.colorScheme.primary
            val outline = MaterialTheme.colorScheme.outline
            val good = MaterialTheme.colorScheme.tertiary
            Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text("${bearing.roundToInt()}° ${PrayerTimes.compassLabel(bearing.toDouble())} from true north", style = MaterialTheme.typography.titleMedium)
                Box(Modifier.size(280.dp), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.fillMaxSize()) {
                        val r = size.minDimension / 2
                        drawCircle(outline, radius = r - 4, style = Stroke(4f))
                        rotate(if (hasSensor) -heading else 0f) {
                            // North tick
                            drawLine(outline, Offset(center.x, center.y - r + 8), Offset(center.x, center.y - r + 36), strokeWidth = 6f)
                            rotate(bearing) {
                                val path = Path().apply {
                                    moveTo(center.x, center.y - r + 24)
                                    lineTo(center.x - 22, center.y)
                                    lineTo(center.x + 22, center.y)
                                    close()
                                }
                                drawPath(path, if (aligned) good else primary)
                            }
                        }
                    }
                }
                Text(
                    when {
                        !hasSensor -> "This phone has no compass. Face ${bearing.roundToInt()}° from north."
                        aligned -> "You're facing the qibla."
                        turn > 0 -> "Turn right ${turn.roundToInt()}°"
                        else -> "Turn left ${(-turn).roundToInt()}°"
                    },
                    style = MaterialTheme.typography.headlineSmall,
                    textAlign = TextAlign.Center,
                )
                if (hasSensor && accuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW) {
                    Text("The compass needs calibrating: move your phone in a figure of eight.", style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                }
                Text("Keep the phone flat and away from metal and magnets.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
            }
        }
        WorshipNav("qibla", Modifier.align(Alignment.BottomCenter))
    }
}
