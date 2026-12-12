package org.fortressofmuslim.app.ui.duas

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.DuasNavItems
import org.fortressofmuslim.app.ui.components.FilterChip
import org.fortressofmuslim.app.ui.components.FloatingNav
import org.fortressofmuslim.app.ui.components.FloatingNavClearance
import org.fortressofmuslim.app.ui.components.PwaRow
import org.fortressofmuslim.app.ui.components.PwaSearchField
import org.fortressofmuslim.app.ui.components.RowText
import org.fortressofmuslim.app.ui.components.SectionHead
import org.fortressofmuslim.app.ui.components.StarButton
import org.fortressofmuslim.app.ui.openTab
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.core.Categories
import org.fortressofmuslim.core.Dua
import org.fortressofmuslim.core.Search

/** A group key is a category ("morning"), a mood ("mood:sad") or "favourites". */
fun duasInGroup(all: List<Dua>, group: String, s: AppSettings): List<Dua> = when {
    group == "favourites" -> all.filter { it.id in s.favouriteDuas }
    group.startsWith("mood:") -> all.filter { Categories.inMood(it, group.removePrefix("mood:")) }
    else -> all.filter { Categories.inCategory(it, group) }
}

fun groupLabel(group: String): String = when {
    group == "favourites" -> "Favourites"
    group.startsWith("mood:") -> "Feeling " + Categories.categoryLabel(group.removePrefix("mood:")).lowercase()
    group == "all" -> "All duas"
    else -> Categories.categoryLabel(group)
}

private object SearchIndex {
    val map: Map<String, String> by lazy { FortressApp.instance.content.duas.associate { it.uid to Search.duaText(it) } }
}

/** The website's row meta: part count, then the first category and mood (js/home.js rowMeta). */
private fun rowMeta(dua: Dua): String {
    val parts = dua.parts.size.coerceAtLeast(1)
    val tags = listOfNotNull(
        dua.categories.firstOrNull { it != "all" }?.let { Categories.categoryLabel(it) },
        dua.moods.firstOrNull()?.let { Categories.categoryLabel(it) },
    )
    return "$parts part${if (parts == 1) "" else "s"}" + if (tags.isEmpty()) "" else " - " + tags.joinToString(" / ")
}

@Composable
fun DuaListScreen(nav: NavHostController, initialGroup: String) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    // "moods" opens the feeling picker, as on the website; a mood link lands on that mood.
    var group by rememberSaveable { mutableStateOf(if (initialGroup.startsWith("mood:")) "moods" else initialGroup) }
    var mood by rememberSaveable { mutableStateOf(if (initialGroup.startsWith("mood:")) initialGroup.removePrefix("mood:") else Categories.moods.first().key) }
    var query by rememberSaveable { mutableStateOf("") }
    val effective = if (group == "moods") "mood:$mood" else group
    val list = remember(effective, query, s.favouriteDuas) {
        val inGroup = duasInGroup(app.content.duas, effective, s)
        if (query.isBlank()) inGroup else Search.duas(inGroup, SearchIndex.map, query)
    }
    val chips = remember(s.favouriteDuas.size) {
        buildList {
            Categories.categories.forEach { add(Triple(it.key, it.label, duasInGroup(app.content.duas, it.key, s).size)) }
            add(Triple("moods", "Moods", app.content.duas.count { it.moods.isNotEmpty() }))
            add(Triple("favourites", "Favourites", s.favouriteDuas.size))
        }
    }
    val moodChips = remember { Categories.moods.map { m -> Triple(m.key, m.label, app.content.duas.count { Categories.inMood(it, m.key) }) } }

    Column(Modifier.fillMaxSize()) {
        AppBar(groupLabel(effective), onBack = { nav.popBackStack() }, subtitle = "${list.size} ${if (group == "favourites") "favourite" else "dua"}${if (list.size == 1) "" else "s"}")
        Box(Modifier.weight(1f).fillMaxWidth()) {
            LazyColumn(
                Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 6.dp, bottom = FloatingNavClearance),
                verticalArrangement = Arrangement.spacedBy(9.dp),
            ) {
                item { PwaSearchField(query, { query = it }, "Search titles, Arabic or meaning") }
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp), contentPadding = PaddingValues(vertical = 4.dp)) {
                        items(chips, key = { it.first }) { (key, label, count) ->
                            FilterChip(selected = group == key, onClick = { group = key }, label = { ChipLabel(label, count) })
                        }
                    }
                }
                if (group == "moods") item {
                    Column {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp), contentPadding = PaddingValues(bottom = 4.dp)) {
                            item { Text("Feeling", color = p.muted, fontSize = 13.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(top = 9.dp, end = 3.dp)) }
                            items(moodChips, key = { it.first }) { (key, label, count) ->
                                FilterChip(selected = mood == key, onClick = { mood = key }, label = { ChipLabel(label, count) })
                            }
                        }
                        Categories.moods.firstOrNull { it.key == mood }?.let {
                            Text(it.description, color = p.muted, fontSize = 12.5.sp, lineHeight = 17.sp)
                        }
                    }
                }
                item { SectionHead("${list.size} ${if (group == "favourites") "favourite" else "dua"}${if (list.size == 1) "" else "s"}") }
                items(list, key = { it.id }) { dua ->
                    PwaRow(onClick = { nav.navigate(Routes.dua(dua.id, if (query.isBlank()) effective else "all")) }) {
                        RowText("${dua.sequence}. ${dua.title}", rowMeta(dua), Modifier.weight(1f))
                        Spacer(Modifier.width(10.dp))
                        StarButton(dua.id in s.favouriteDuas, { app.settings.toggleFavouriteDua(dua.id) })
                    }
                }
                if (list.isEmpty()) item {
                    Text(
                        if (group == "favourites" && query.isBlank()) "Tap the star on a dua to keep it here." else "No duas found.",
                        modifier = Modifier.fillMaxWidth().padding(24.dp),
                        color = p.muted,
                        textAlign = TextAlign.Center,
                    )
                }
            }
            FloatingNav(
                items = DuasNavItems,
                selected = group.takeIf { g -> DuasNavItems.any { it.key == g } },
                onSelect = { if (it == "home") nav.openTab("home") else { group = it; query = "" } },
                modifier = Modifier.align(Alignment.BottomCenter),
            )
        }
    }
}

/** A chip's label with its count in a small tinted pill (.chip-count). */
@Composable
fun ChipLabel(label: String, count: Int?) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label)
        if (count != null) {
            val tint = LocalContentColor.current
            Text(
                "$count",
                fontSize = 11.5.sp,
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier.padding(start = 5.dp).clip(RoundedCornerShape(50)).background(tint.copy(alpha = 0.16f)).padding(horizontal = 6.dp, vertical = 1.dp),
            )
        }
    }
}
