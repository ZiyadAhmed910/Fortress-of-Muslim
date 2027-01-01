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
import org.fortressofmuslim.app.ui.openTab
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.Chip
import org.fortressofmuslim.app.ui.web.ChipStrip
import org.fortressofmuslim.app.ui.web.DuaRow
import org.fortressofmuslim.app.ui.web.DuasBottomNav
import org.fortressofmuslim.app.ui.web.DuasPageBottom
import org.fortressofmuslim.app.ui.web.EmptyState
import org.fortressofmuslim.app.ui.web.LoadMoreButton
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.SearchWrap
import org.fortressofmuslim.app.ui.web.SectionHead
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.boxShadow
import org.fortressofmuslim.app.ui.web.press
import androidx.compose.foundation.layout.heightIn
import androidx.compose.ui.graphics.Color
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
    val parts = dua.parts.size
    val tags = listOfNotNull(
        Categories.categoriesOf(dua).firstOrNull { it != "all" }?.let { Categories.categoryLabel(it) },
        dua.moods.firstOrNull()?.let { Categories.categoryLabel(it) },
    )
    return "$parts part${if (parts == 1) "" else "s"}" + if (tags.isEmpty()) "" else " - " + tags.joinToString(" / ")
}

/** The top bar's title for a list (categories.js groupLabel). */
fun listTitle(group: String): String = when (group) {
    "all" -> "All Duas"
    "moods" -> "Moods"
    "favourites" -> "Favourites"
    else -> Categories.categoryLabel(group)
}

/** The top bar's subtitle for a list (home.js subtitleForFilter). */
fun listSubtitle(group: String, mood: String?): String = when (group) {
    "all" -> "Every supplication in the collection"
    "favourites" -> "The duas you have saved"
    "moods" -> if (mood != null) "${Categories.categoryLabel(mood)} duas" else "Duas by feeling"
    "ruqyah" -> "Protection and healing"
    else -> Categories.categories.firstOrNull { it.key == group }?.description ?: "Filtered supplications"
}

private val quickFilters = listOf("all", "morning", "evening", "sleep", "salah", "travel", "protection", "ruqyah", "other")

@Composable
fun DuaListScreen(nav: NavHostController, initialGroup: String, plain: Boolean = false) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    // "moods" opens on the first feeling, as on the website; a mood link lands on that mood.
    var group by rememberSaveable { mutableStateOf(if (initialGroup.startsWith("mood:")) "moods" else initialGroup) }
    var mood by rememberSaveable { mutableStateOf(if (initialGroup.startsWith("mood:")) initialGroup.removePrefix("mood:") else "anxious") }
    var query by rememberSaveable { mutableStateOf("") }
    // The plain home's Favourites button (.favourites-fab): narrows whatever chip is chosen to the saved duas.
    var favouritesOnly by rememberSaveable { mutableStateOf(false) }
    var visible by rememberSaveable(group, mood, query, favouritesOnly) { mutableStateOf(36) }
    val effective = if (group == "moods") "mood:$mood" else group
    val list = remember(effective, query, s.favouriteDuas, favouritesOnly) {
        val inGroup = duasInGroup(app.content.duas, effective, s).let { all -> if (favouritesOnly) all.filter { it.id in s.favouriteDuas } else all }
        val q = Search.normalize(query)
        if (q.isEmpty()) inGroup else inGroup.filter { Search.matches(SearchIndex.map[it.uid] ?: "", q) }
    }
    val duas = app.content.duas
    val chips = remember {
        quickFilters.map { Triple(it, Categories.categories.first { c -> c.key == it }.label, duas.count { d -> Categories.inCategory(d, it) }) } +
            Triple("moods", "Moods", duas.count { it.moods.isNotEmpty() })
    }
    val moodChips = remember { Categories.moods.map { m -> Triple(m.key, m.label, duas.count { Categories.inMood(it, m.key) }) } }
    val state = rememberLazyListState()
    val scope = rememberCoroutineScope()
    fun open(g: String) {
        if (!plain && (g == "all" || g == "home")) { nav.openTab("home"); return }
        group = g
        query = ""
        scope.launch { state.scrollToItem(0) }
    }
    val label = if (group == "favourites" || favouritesOnly) "favourite" else "dua"

    WebLazyPage(
        if (plain) Bar("Fortress of Muslim", "Supplications and remembrances - works offline")
        else Bar(listTitle(group), listSubtitle(group, mood.takeIf { group == "moods" }), back = { nav.openTab("home") }),
        state = state,
        bottom = DuasPageBottom,
        overlay = {
            if (plain) FavouritesFab(favouritesOnly, Modifier.align(Alignment.BottomCenter)) { favouritesOnly = !favouritesOnly }
            else DuasBottomNav(group) { open(it) }
        },
    ) {
        item(key = "modes") { ModeSwitch("duas") }
        item(key = "search") { SearchWrap(query, { query = it }, "Search all duas") }
        item(key = "chips") {
            ChipStrip(chips.map { (key, text, count) -> Chip(key, text, count, key == group) }, { open(it) })
        }
        if (group == "moods") item(key = "moods") {
            // .mood-panel: "Feeling", then the mood chips, then the mood's description underneath.
            Column(Modifier.fillMaxWidth().padding(bottom = 0.2.rd)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    T("Feeling", 0.82.rsp, p.muted, weight = 800, modifier = Modifier.padding(end = 0.6.rd, bottom = 0.6.rd))
                    ChipStrip(moodChips.map { (key, text, count) -> Chip(key, text, count, key == mood) }, { mood = it })
                }
                T(Categories.moods.firstOrNull { it.key == mood }?.description ?: "Choose a feeling to find related duas.", 0.78.rsp, p.muted, lineHeight = 1.4, modifier = Modifier.padding(top = 0.6.rd))
            }
        }
        item(key = "head") { SectionHead("${list.size} $label${if (list.size == 1) "" else "s"}", "Clear", { query = "" }) }
        if (list.isEmpty()) item(key = "empty") { EmptyState("No duas found.") }
        itemsIndexed(list.take(visible), key = { _, d -> d.id }) { i, dua ->
            DuaRow(
                "${dua.id}. ${dua.title}", rowMeta(dua), dua.id in s.favouriteDuas,
                onOpen = { nav.navigate(Routes.dua(dua.id, if (query.isBlank()) effective else "all", Search.matchingPart(dua, Search.normalize(query)))) },
                onStar = { app.settings.toggleFavouriteDua(dua.id) },
                modifier = Modifier.padding(top = if (i == 0) 0.dp else 0.55.rd),
            )
        }
        if (list.size > visible) item(key = "more") {
            LoadMoreButton("Load more (${list.size - visible})") { visible += 36 }
        }
    }
}

/** .favourites-fab: the plain home's one floating button, Favourites or, once on, All duas. */
@Composable
private fun FavouritesFab(active: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val p = LocalPwa.current
    Row(
        modifier.padding(bottom = 1.rd)
            .boxShadow(0.dp, 12.dp, 34.dp, Color(0x5703395D), pill = true)
            .box(0.dp, p.accentStrong, pill = true)
            .press(onClick = onClick)
            .heightIn(min = 3.rd).padding(horizontal = 1.1.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.45.rd),
    ) {
        T("\u2605", 1.rsp, Color.White)
        T(if (active) "All duas" else "Favourites", 1.rsp, Color.White)
    }
}
