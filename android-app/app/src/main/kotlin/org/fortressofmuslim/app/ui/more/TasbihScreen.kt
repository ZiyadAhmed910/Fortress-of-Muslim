package org.fortressofmuslim.app.ui.more

import org.fortressofmuslim.app.ui.components.WorshipNav
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import android.view.HapticFeedbackConstants
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import org.fortressofmuslim.app.ui.components.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle

private data class Preset(val key: String, val label: String, val arabic: String, val target: Int)

// The same three presets as the PWA's tasbih (js/tasbih.js).
private val presets = listOf(
    Preset("subhanallah", "SubhanAllah", "سُبْحَانَ ٱللَّهِ", 33),
    Preset("alhamdulillah", "Alhamdulillah", "ٱلْحَمْدُ لِلَّهِ", 33),
    Preset("allahuakbar", "Allahu Akbar", "ٱللَّهُ أَكْبَرُ", 34),
)

@Serializable
private data class TasbihState(val preset: String = "subhanallah", val count: Int = 0, val rounds: Int = 0)

private val json = Json { ignoreUnknownKeys = true }

@Composable
fun TasbihScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val view = LocalView.current
    val saved = remember { runCatching { json.decodeFromString(TasbihState.serializer(), app.settings.current.tasbihJson) }.getOrDefault(TasbihState()) }
    var presetKey by remember { mutableStateOf(saved.preset) }
    var count by remember { mutableIntStateOf(saved.count) }
    var rounds by remember { mutableIntStateOf(saved.rounds) }
    var lifetime by remember { mutableLongStateOf(app.settings.current.tasbihLifetime) }
    val preset = presets.firstOrNull { it.key == presetKey } ?: presets.first()

    fun save() = app.settings.setTasbih(json.encodeToString(TasbihState.serializer(), TasbihState(presetKey, count, rounds)), lifetime)

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().padding(bottom = FloatingNavClearance)) {
            AppBar("Tasbih", subtitle = "Lifetime: $lifetime")
            ModeSwitch("prayer")
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                presets.forEach { p ->
                    FilterChip(selected = p.key == presetKey, onClick = { presetKey = p.key; count = 0; rounds = 0; save() }, label = { Text(p.label) })
                }
            }
            Column(Modifier.fillMaxWidth().weight(1f).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                Text(preset.arabic, style = arabicStyle(32.sp).copy(textAlign = TextAlign.Center))
                Text(preset.label, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(bottom = 24.dp))
                Box(
                    Modifier
                        .size(220.dp)
                        .background(MaterialTheme.colorScheme.primaryContainer, CircleShape)
                        .clickable {
                            count++
                            lifetime++
                            if (count >= preset.target) {
                                count = 0
                                rounds++
                                view.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                            } else view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
                            save()
                        },
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("$count", fontSize = 64.sp, color = MaterialTheme.colorScheme.onPrimaryContainer)
                        Text("of ${preset.target}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onPrimaryContainer)
                    }
                }
                Text("Rounds: $rounds", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 24.dp))
                OutlinedButton(onClick = { count = 0; rounds = 0; save() }, modifier = Modifier.padding(top = 8.dp)) { Text("Reset") }
            }
        }
        WorshipNav("tasbih", Modifier.align(Alignment.BottomCenter))
    }
}
