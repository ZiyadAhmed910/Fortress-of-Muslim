package org.fortressofmuslim.app.ui.online

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Api
import org.fortressofmuslim.app.data.Collection
import org.fortressofmuslim.app.data.Hadith
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.arabicStyle

@Composable
fun HadithScreen(nav: NavHostController) {
    val scope = rememberCoroutineScope()
    var collections by remember { mutableStateOf<List<Collection>>(emptyList()) }
    var collection by rememberSaveable { mutableStateOf("") }
    var query by rememberSaveable { mutableStateOf("") }
    var submitted by rememberSaveable { mutableStateOf("") }
    val rows = remember { mutableStateListOf<Hadith>() }
    var cursor by remember { mutableStateOf<String?>(null) }
    var total by remember { mutableStateOf<Int?>(null) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun load(reset: Boolean) = scope.launch {
        if (loading && !reset) return@launch
        loading = true; error = null
        try {
            val page = Api.hadith(collection, submitted, if (reset) null else cursor)
            if (reset) rows.clear()
            rows.addAll(page.data)
            cursor = page.pagination.nextCursor
            total = page.meta.total ?: rows.size
        } catch (e: Exception) {
            error = e.message
        } finally { loading = false }
    }

    LaunchedEffect(Unit) { runCatching { collections = Api.collections() } }
    LaunchedEffect(collection, submitted) { load(true) }

    Column(Modifier.fillMaxSize()) {
        AppBar("Hadith", onBack = { nav.popBackStack() }, subtitle = total?.let { "%,d hadith".format(it) } ?: "Needs an internet connection")
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            leadingIcon = { Icon(Icons.Filled.Search, null) },
            placeholder = { Text("Search hadith") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { submitted = query.trim() }),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        )
        if (collections.isNotEmpty()) LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)) {
            item { FilterChip(selected = collection == "", onClick = { collection = "" }, label = { Text("All") }, modifier = Modifier.padding(end = 8.dp)) }
            items(collections, key = { it.slug }) { c ->
                FilterChip(selected = collection == c.slug, onClick = { collection = c.slug }, label = { Text(c.title) }, modifier = Modifier.padding(end = 8.dp))
            }
        }
        LazyColumn(Modifier.fillMaxSize()) {
            items(rows, key = { it.id }) { h ->
                Column(Modifier.fillMaxWidth().clickable { nav.navigate("hadith/${android.net.Uri.encode(h.id)}") }.padding(16.dp)) {
                    Text("${h.collection.title} ${h.displayNumber}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.title, style = MaterialTheme.typography.bodyLarge)
                    val where = listOfNotNull(h.book?.title, h.chapter?.title).filter { it.isNotBlank() }.joinToString(" | ").ifBlank { h.narrator.orEmpty() }
                    if (where.isNotBlank()) Text(where, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                HorizontalDivider()
            }
            item {
                Column(Modifier.fillMaxWidth().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    when {
                        loading -> CircularProgressIndicator()
                        error != null -> { Text(error!!, color = MaterialTheme.colorScheme.error); OutlinedButton(onClick = { load(rows.isEmpty()) }) { Text("Try again") } }
                        cursor != null -> OutlinedButton(onClick = { load(false) }) { Text("Load more") }
                        rows.isEmpty() -> Text("No hadith matched this search.")
                    }
                }
            }
        }
    }
}

@Composable
fun HadithDetailScreen(nav: NavHostController, id: String) {
    val s by FortressApp.instance.settings.state.collectAsStateWithLifecycle()
    var hadith by remember { mutableStateOf<Hadith?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val uri = LocalUriHandler.current
    LaunchedEffect(id) { try { hadith = Api.hadithById(id) } catch (e: Exception) { error = e.message } }
    val h = hadith
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        AppBar(h?.let { "${it.collection.title} ${it.displayNumber}" } ?: "Hadith", onBack = { nav.popBackStack() })
        when {
            error != null -> Text(error!!, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(16.dp))
            h == null -> CircularProgressIndicator(Modifier.padding(24.dp))
            else -> Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.title, style = MaterialTheme.typography.titleLarge)
                Meta("Book", h.book?.title ?: "Not specified")
                Meta("Narrator", h.narrator ?: "Not specified")
                Meta("Grade", h.grade?.value ?: "Not supplied")
                Meta("Verification", h.verificationStatus)
                h.segments.forEach { seg ->
                    if (seg.kind == "arabic") Text(seg.text, style = arabicStyle(s.arabicSize.sp), modifier = Modifier.fillMaxWidth())
                    else Text(seg.text, style = MaterialTheme.typography.bodyLarge)
                }
                h.canonicalUrl?.let { url -> OutlinedButton(onClick = { uri.openUri(url) }) { Text("Open on the website") } }
            }
        }
    }
}

@Composable
private fun Meta(label: String, value: String) {
    Row {
        Text(label, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(end = 12.dp))
        Text(value, style = MaterialTheme.typography.bodyMedium)
    }
}
