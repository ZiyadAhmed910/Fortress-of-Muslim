package org.fortressofmuslim.app.ui.online

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.sp
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.theme.LocalPwa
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.CircularProgressIndicator
import org.fortressofmuslim.app.ui.components.FilterChip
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

    val p = LocalPwa.current
    Column(Modifier.fillMaxSize()) {
        AppBar("Hadith", subtitle = total?.let { "%,d hadith".format(it) } ?: "Needs an internet connection")
        ModeSwitch("hadith")
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 6.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(9.dp),
        ) {
            item {
                // The website's online search: a field with a filled round search button (.online-search).
                val shape = RoundedCornerShape(12.dp)
                Row(
                    Modifier.fillMaxWidth().shadow(8.dp, shape, ambientColor = p.shadow, spotColor = p.shadow).clip(shape)
                        .background(p.paperStrong).border(1.dp, p.line, shape).padding(end = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Search, null, tint = p.accentStrong, modifier = Modifier.padding(start = 12.dp, end = 8.dp).size(20.dp))
                    BasicTextField(
                        value = query,
                        onValueChange = { query = it },
                        singleLine = true,
                        textStyle = TextStyle(color = p.ink, fontSize = 16.sp),
                        cursorBrush = SolidColor(p.accent),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                        keyboardActions = KeyboardActions(onSearch = { submitted = query.trim() }),
                        modifier = Modifier.weight(1f).padding(vertical = 15.dp),
                        decorationBox = { inner -> Box { if (query.isEmpty()) Text("Search Hadith", color = p.muted, fontSize = 16.sp); inner() } },
                    )
                    Box(
                        Modifier.size(35.dp).clip(CircleShape).background(p.accentStrong).clickable { submitted = query.trim() },
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, "Search Hadith", tint = p.onAccentStrong) }
                }
            }
            if (collections.isNotEmpty()) item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp), contentPadding = PaddingValues(vertical = 4.dp)) {
                    item { FilterChip(selected = collection == "", onClick = { collection = "" }, label = { Text("All") }) }
                    items(collections, key = { it.slug }) { c ->
                        FilterChip(selected = collection == c.slug, onClick = { collection = c.slug }, label = { Text(c.title) })
                    }
                }
            }
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        when { error != null && rows.isEmpty() -> "Connect to browse Hadith"; total != null -> "%,d results".format(total); else -> "Loading" },
                        color = p.muted, fontSize = 14.5.sp, modifier = Modifier.weight(1f),
                    )
                    Box(Modifier.size(7.dp).clip(CircleShape).background(Color(0xFF1A7650)))
                    Text("Online", color = Color(0xFF1A7650), fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(start = 5.dp))
                }
            }
            items(rows, key = { it.id }) { h ->
                // .hadith-row: reference in blue, the chapter in bold, where it sits in muted text, a chevron.
                val shape = RoundedCornerShape(10.dp)
                Row(
                    Modifier.fillMaxWidth().clip(shape).background(p.paperStrong).border(1.dp, p.line, shape)
                        .clickable { nav.navigate("hadith/${android.net.Uri.encode(h.id)}") }
                        .padding(start = 14.dp, end = 10.dp, top = 13.dp, bottom = 13.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("${h.collection.title} ${h.displayNumber}", color = p.accentStrong, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                        Text(h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.title, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Bold, lineHeight = 20.sp, modifier = Modifier.padding(top = 3.dp))
                        val where = listOfNotNull(h.book?.title, h.chapter?.title).filter { it.isNotBlank() }.joinToString(" | ").ifBlank { h.narrator.orEmpty() }
                        if (where.isNotBlank()) Text(where, color = p.muted, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 3.dp))
                    }
                    Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = p.accentStrong)
                }
            }
            item {
                Column(Modifier.fillMaxWidth().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    when {
                        loading -> CircularProgressIndicator(color = p.accentStrong)
                        error != null -> { Text(error!!, color = MaterialTheme.colorScheme.error); LoadMoreButton("Try again") { load(rows.isEmpty()) } }
                        cursor != null -> LoadMoreButton("Load more") { load(false) }
                        rows.isEmpty() -> Text("No hadith matched this search.", color = p.muted)
                    }
                }
            }
        }
    }
}

/** The website's centred pill button for more results (.load-more-button). */
@Composable
fun LoadMoreButton(label: String, onClick: () -> Unit) {
    val p = LocalPwa.current
    val shape = RoundedCornerShape(50)
    Box(
        Modifier.widthIn(min = 200.dp).shadow(4.dp, shape, ambientColor = p.shadow, spotColor = p.shadow).clip(shape)
            .background(p.paperStrong).border(1.dp, p.line, shape).clickable(onClick = onClick).padding(horizontal = 18.dp, vertical = 12.dp),
        contentAlignment = Alignment.Center,
    ) { Text(label, color = p.accentStrong, fontWeight = FontWeight.ExtraBold) }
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
