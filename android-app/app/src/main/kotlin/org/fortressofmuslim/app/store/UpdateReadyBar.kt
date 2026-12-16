package org.fortressofmuslim.app.store

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.unit.dp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.quran.SmallAction
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.rsp

/** A new version from Google Play has downloaded: one bar, above the bottom navigation, to restart. */
@Composable
fun UpdateReadyBar(modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(14.dp)
    Row(
        modifier.navigationBarsPadding().padding(start = 12.dp, end = 12.dp, bottom = 132.dp)
            .widthIn(max = 520.dp).fillMaxWidth()
            .shadow(8.dp, shape).clip(shape).background(p.paperStrong)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        T("A new version is ready.", 0.92.rsp, p.ink, Modifier.weight(1f), weight = 600)
        SmallAction("Restart", secondary = false) { PlayStore.restartIntoUpdate() }
    }
}
