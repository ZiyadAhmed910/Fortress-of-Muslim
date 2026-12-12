package org.fortressofmuslim.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.SkipPrevious
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.playback.MediaKey

/** The bar above the tabs while anything is loaded in the player. Tapping it opens what's playing. */
@Composable
fun MiniPlayer(onOpen: (MediaKey) -> Unit) {
    val player = FortressApp.instance.player
    val now by player.state.collectAsStateWithLifecycle()
    val key = now.key ?: return
    Surface(color = MaterialTheme.colorScheme.secondaryContainer, tonalElevation = 2.dp) {
        Row(
            Modifier.fillMaxWidth().clickable { onOpen(key) }.padding(start = 16.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(now.title, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(now.subtitle, style = MaterialTheme.typography.bodySmall, maxLines = 1, color = MaterialTheme.colorScheme.onSecondaryContainer)
            }
            IconButton(onClick = { player.previous() }, enabled = now.hasPrevious) { Icon(Icons.Filled.SkipPrevious, "Previous") }
            IconButton(onClick = { player.toggle() }) {
                when {
                    now.isBuffering -> CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                    now.isPlaying -> Icon(Icons.Filled.Pause, "Pause")
                    else -> Icon(Icons.Filled.PlayArrow, "Play")
                }
            }
            IconButton(onClick = { player.next() }, enabled = now.hasNext) { Icon(Icons.Filled.SkipNext, "Next") }
            IconButton(onClick = { player.stop() }) { Icon(Icons.Filled.Close, "Stop") }
        }
    }
}
