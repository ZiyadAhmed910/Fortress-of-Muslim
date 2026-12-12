package org.fortressofmuslim.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.ui.unit.sp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em

/**
 * The website's top bar (.topbar): a round back button on the left, the logo and title centred with
 * a muted subtitle under it, and the round settings button on the right.
 */
@Composable
fun AppBar(
    title: String,
    onBack: (() -> Unit)? = null,
    subtitle: String? = null,
    actions: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit = {},
    showLogo: Boolean = onBack == null,
    showSettings: Boolean = true,
) {
    val p = LocalPwa.current
    val nav = LocalNav.current
    Row(
        Modifier.fillMaxWidth().background(p.paperStrong.copy(alpha = 0.86f)).padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(44.dp), contentAlignment = Alignment.Center) {
            if (onBack != null) CircleIconButton(Icons.AutoMirrored.Filled.KeyboardArrowLeft, "Back", onBack)
        }
        Column(Modifier.weight(1f).padding(horizontal = 6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (showLogo) {
                    Logo(30.dp)
                    Spacer(Modifier.width(7.dp))
                }
                Text(title, color = p.ink, fontSize = 19.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            if (subtitle != null) Text(subtitle, color = p.muted, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 2.dp))
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
            actions()
            if (showSettings && nav != null) {
                CircleIconButton(Icons.Outlined.Settings, "Settings", { nav.navigate("settings") { launchSingleTop = true } })
            } else if (onBack != null) {
                Spacer(Modifier.width(44.dp))
            }
        }
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = modifier.padding(horizontal = 16.dp, vertical = 8.dp),
    )
}

/** Arabic set right to left with generous line height, the way the PWA's reader sets it. */
fun arabicStyle(size: TextUnit): TextStyle = TextStyle(
    fontSize = size,
    lineHeight = 1.9.em,
    textDirection = TextDirection.Rtl,
    // The website asks for Traditional Arabic, then Scheherazade, then Noto Naskh: Android's serif
    // family falls back to Noto Naskh Arabic for Arabic script.
    fontFamily = androidx.compose.ui.text.font.FontFamily.Serif,
)

@Composable
fun SwitchRow(title: String, checked: Boolean, onChange: (Boolean) -> Unit, subtitle: String? = null) {
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.width(12.dp))
        Switch(checked = checked, onCheckedChange = onChange)
    }
}

val ScreenPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)
val ItemSpacing = Arrangement.spacedBy(8.dp)
