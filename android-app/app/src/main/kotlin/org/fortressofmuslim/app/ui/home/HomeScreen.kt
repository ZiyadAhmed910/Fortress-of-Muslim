package org.fortressofmuslim.app.ui.home

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.DuasNavItems
import org.fortressofmuslim.app.ui.components.FloatingNav
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.rememberSvgArt
import org.fortressofmuslim.app.ui.duas.duasInGroup
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.core.Categories
import org.fortressofmuslim.core.Dua

/** One artwork tile on the home page, the same nine the website shows (index.html .advanced-card). */
private data class ArtCard(val key: String, val title: String, val sub: String, val art: String)

private val cards = listOf(
    ArtCard("all", "All Duas", "Every supplication in the collection", "all-duas"),
    ArtCard("morning", "Morning", "Morning and waking remembrances", "morning"),
    ArtCard("evening", "Evening", "Evening remembrances", "evening"),
    ArtCard("sleep", "Sleep", "Before sleep and night protection", "before-sleep"),
    ArtCard("salah", "Salah", "Prayer, mosque, and ablution", "salah"),
    ArtCard("travel", "Travel", "Travel, pilgrimage, and journeys", "travel"),
    ArtCard("favourites", "Favourites", "The duas you have saved", "favourites"),
    ArtCard("moods", "Moods", "Duas by feeling", "moods"),
    ArtCard("ruqyah", "Ruqyah", "Protection and healing", "ruqyah"),
)

/** The badge on each tile, worded as the website words it (js/home.js renderAdvancedCardCounts). */
private fun countLabel(key: String, duas: List<Dua>, s: AppSettings): String = when (key) {
    "favourites" -> s.favouriteDuas.size.let { if (it > 0) "$it saved" else "None saved yet" }
    "moods" -> "${Categories.moods.count { m -> duas.any { Categories.inMood(it, m.key) } }} moods"
    else -> duasInGroup(duas, key, s).sumOf { it.parts.size.coerceAtLeast(1) }.let { "$it ${if (it == 1) "reading" else "readings"}" }
}

@Composable
fun HomeScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    val counts = remember(s.favouriteDuas) { cards.associate { it.key to countLabel(it.key, app.content.duas, s) } }

    Column(Modifier.fillMaxSize()) {
        AppBar("Fortress of Muslim", subtitle = "Supplications and remembrances")
        ModeSwitch("home")
        Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.widthIn(max = 540.dp).fillMaxSize(),
                contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 8.dp, bottom = FloatingNavClearance),
                horizontalArrangement = Arrangement.spacedBy(13.dp),
                verticalArrangement = Arrangement.spacedBy(13.dp),
            ) {
                items(cards, key = { it.key }, span = { GridItemSpan(if (it.key == "all") maxLineSpan else 1) }) { card ->
                    ArtTile(card, counts[card.key], featured = card.key == "all") {
                        nav.navigate(Routes.duas(card.key))
                    }
                }
            }
            FloatingNav(
                items = DuasNavItems,
                selected = "home",
                onSelect = { if (it != "home") nav.navigate(Routes.duas(it)) },
                modifier = Modifier.align(Alignment.BottomCenter),
            )
        }
    }
}

private val labelShadow = Shadow(Color(0x73000000), Offset(0f, 2f), 6f)

@Composable
private fun ArtTile(card: ArtCard, count: String?, featured: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(15.dp)
    // The artwork is 1200 by 520; tiles crop it to fill, as the website's object-fit: cover does.
    val art = rememberSvgArt("art/cards/${card.art}.svg", if (featured) 1080 else 720, if (featured) 468 else 312)
    Box(
        Modifier.fillMaxWidth()
            .aspectRatio(if (featured) 30f / 13f else 1.65f)
            .shadow(9.dp, shape, ambientColor = p.shadow, spotColor = p.shadow)
            .clip(shape)
            .background(p.paperStrong)
            .border(1.dp, p.line, shape)
            .clickable(onClick = onClick),
    ) {
        if (art != null) Image(art, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        Column(
            Modifier.align(Alignment.BottomStart).fillMaxWidth()
                .background(Brush.verticalGradient(0f to Color.Transparent, 0.58f to Color(0x9E050B16), 1f to Color(0xDB050B16)))
                .padding(start = if (featured) 17.dp else 13.dp, end = 13.dp, top = if (featured) 38.dp else 26.dp, bottom = if (featured) 14.dp else 10.dp),
        ) {
            Text(
                card.title,
                style = TextStyle(color = Color.White, fontSize = if (featured) 22.sp else 16.sp, fontWeight = FontWeight.Bold, lineHeight = 1.15.em, shadow = labelShadow),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                card.sub,
                style = TextStyle(color = Color(0xD6FFFFFF), fontSize = if (featured) 13.sp else 11.sp, lineHeight = 1.28.em, shadow = labelShadow),
                maxLines = 2,
                minLines = if (featured) 1 else 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(top = 2.dp),
            )
        }
        if (count != null) {
            Text(
                count,
                color = Color.White,
                fontSize = if (featured) 11.sp else 10.sp,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.align(Alignment.TopEnd).padding(if (featured) 11.dp else 8.dp)
                    .clip(RoundedCornerShape(50)).background(Color(0x80050B16)).padding(horizontal = 8.dp, vertical = 3.dp),
            )
        }
    }
}
