package org.fortressofmuslim.app.ui.duas

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.AppSettings
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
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

@Composable
fun DuaListScreen(nav: NavHostController, initialGroup: String) {
    val app = FortressApp.instance
    val s by app.settings.state.collectAsStateWithLifecycle()
    var group by rememberSaveable { mutableStateOf(initialGroup) }
    var query by rememberSaveable { mutableStateOf("") }
    val list = remember(group, query, s.favouriteDuas) {
        val inGroup = duasInGroup(app.content.duas, group, s)
        if (query.isBlank()) inGroup else Search.duas(inGroup, SearchIndex.map, query)
    }
    val chips = remember(s.favouriteDuas.isEmpty()) {
        buildList {
            Categories.categories.forEach { add(it.key to it.label) }
            if (s.favouriteDuas.isNotEmpty()) add("favourites" to "Favourites")
            Categories.moods.forEach { add("mood:${it.key}" to it.label) }
        }
    }

    Column(Modifier.fillMaxSize()) {
        AppBar(groupLabel(group), subtitle = "${list.size} duas")
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            leadingIcon = { Icon(Icons.Filled.Search, null) },
            placeholder = { Text("Search titles, Arabic or meaning") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        )
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)) {
            items(chips, key = { it.first }) { (key, label) ->
                FilterChip(selected = group == key, onClick = { group = key }, label = { Text(label) }, modifier = Modifier.padding(end = 8.dp))
            }
        }
        LazyColumn(Modifier.fillMaxSize()) {
            items(list, key = { it.id }) { dua ->
                DuaRow(dua, dua.id in s.favouriteDuas) { nav.navigate(Routes.dua(dua.id, if (query.isBlank()) group else "all")) }
                HorizontalDivider()
            }
            if (list.isEmpty()) item {
                Text(
                    if (group == "favourites") "Tap the heart on a dua to keep it here." else "No duas match that search.",
                    modifier = Modifier.padding(24.dp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun DuaRow(dua: Dua, favourite: Boolean, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("${dua.sequence}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(end = 12.dp))
        Column(Modifier.weight(1f)) {
            Text(dua.title, style = MaterialTheme.typography.bodyLarge, maxLines = 2, overflow = TextOverflow.Ellipsis)
            val first = dua.parts.firstOrNull()?.firstOrNull { it.kind == "arabic" }?.text
            if (first != null) Text(first, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (favourite) Icon(Icons.Filled.Favorite, "Favourite", tint = MaterialTheme.colorScheme.primary)
    }
}
