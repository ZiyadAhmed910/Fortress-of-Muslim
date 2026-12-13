package org.fortressofmuslim.app.ui.online

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.launch
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.data.Api
import org.fortressofmuslim.app.data.Collection
import org.fortressofmuslim.app.data.Hadith
import org.fortressofmuslim.app.ui.duas.Segment
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.EmptyState
import org.fortressofmuslim.app.ui.web.Icons
import org.fortressofmuslim.app.ui.web.LoadMoreButton
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WebTextStyle
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import java.text.NumberFormat
import java.util.Locale

private val Online = Color(0xFF1A7650)
private fun count(n: Int) = NumberFormat.getIntegerInstance(Locale.US).format(n)

/** The website's Hadith Library (hadith.js): search, collection filters, the result list. */
@Composable
fun HadithScreen(nav: NavHostController) {
    val p = LocalPwa.current
    val scope = rememberCoroutineScope()
    var collections by remember { mutableStateOf<List<Collection>?>(null) }
    var collectionsError by remember { mutableStateOf<String?>(null) }
    var collection by rememberSaveable { mutableStateOf("") }
    var input by rememberSaveable { mutableStateOf("") }
    var query by rememberSaveable { mutableStateOf("") }
    val rows = remember { mutableStateListOf<Hadith>() }
    var cursor by remember { mutableStateOf<String?>(null) }
    var countText by remember { mutableStateOf("Connect to browse Hadith") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var empty by remember { mutableStateOf(false) }

    fun load(reset: Boolean) = scope.launch {
        if (loading && !reset) return@launch
        if (!reset && cursor == null) return@launch
        loading = true
        if (reset) { cursor = null; rows.clear(); error = null; empty = false }
        try {
            // As on the website, a search needs two characters; anything shorter just lists.
            val page = Api.hadith(collection, if (query.length >= 2) query else "", if (reset) null else cursor)
            rows.addAll(page.data)
            cursor = page.pagination.nextCursor
            val total = page.meta.total ?: page.data.size
            countText = "${count(total)} Hadith${if (total == 1) "" else "s"}"
            empty = reset && page.data.isEmpty()
        } catch (e: Exception) {
            countText = "Hadith unavailable"
            error = e.message ?: "Hadith unavailable"
        } finally { loading = false }
    }

    LaunchedEffect(Unit) {
        try { collections = Api.collections() } catch (e: Exception) { collectionsError = e.message ?: "Collections unavailable" }
    }
    LaunchedEffect(collection, query) { load(true) }

    WebLazyPage(Bar("Hadith Library", "Bukhari, Muslim, and Tirmidhi - online"), maxWidth = 46.rd, bottom = 1.5.rd) {
        item { ModeSwitch("hadith") }
        item {
            Column(Modifier.padding(top = 0.2.rd)) {
                OnlineSearch(input, { input = it }, "Search Hadith") { query = input.trim() }
                // .online-filter-strip
                Row(
                    Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(vertical = 0.7.rd),
                    horizontalArrangement = Arrangement.spacedBy(0.45.rd),
                ) {
                    val list = collections
                    when {
                        list != null -> {
                            val all = Collection("", "All", list.sumOf { it.recordCount })
                            (listOf(all) + list).forEach { c ->
                                OnlineFilter(c.title, count(c.recordCount), c.slug == collection) { collection = c.slug }
                            }
                        }
                        collectionsError != null -> T(collectionsError!!, 0.9.rsp, Color(0xFFB3261E))
                    }
                }
                // .section-head: the result count and the Online mark
                Row(
                    Modifier.fillMaxWidth().padding(top = 0.25.rd, bottom = 0.7.rd),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(1.rd),
                ) {
                    T(countText, 0.92.rsp, p.muted, Modifier.weight(1f))
                    OnlineIndicator()
                }
            }
        }
        when {
            rows.isEmpty() && loading -> items(6) { Skeleton(Modifier.padding(bottom = 0.55.rd)) }
            error != null && rows.isEmpty() -> item { EmptyState(error!!) }
            empty -> item { EmptyState("No Hadith matched this query.") }
            else -> items(rows, key = { it.id }) { h ->
                HadithRow(h, Modifier.padding(bottom = 0.55.rd)) { nav.navigate("hadith/${android.net.Uri.encode(h.id)}") }
            }
        }
        if (cursor != null && rows.isNotEmpty()) item {
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { LoadMoreButton("Load more") { load(false) } }
        }
    }
}

/** .online-search: magnifier, the field, and a round accent submit button. */
@Composable
fun OnlineSearch(value: String, onChange: (String) -> Unit, placeholder: String, onSubmit: () -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().themeShadow(0.75.rd).box(0.75.rd, p.paperStrong),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.width(2.5.rd), contentAlignment = Alignment.Center) { SvgIcon(Icons.Search, 1.15.rd, p.accentStrong) }
        androidx.compose.foundation.text.BasicTextField(
            value = value,
            onValueChange = { onChange(it.take(200)) },
            singleLine = true,
            textStyle = WebTextStyle.copy(color = p.ink, fontSize = 1.rsp),
            cursorBrush = SolidColor(p.ink),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { onSubmit() }),
            modifier = Modifier.weight(1f),
            decorationBox = { inner ->
                Box(Modifier.heightIn(min = 3.rd), contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) T(placeholder, 1.rsp, Color(0xFF757575), maxLines = 1)
                    inner()
                }
            },
        )
        Box(Modifier.width(2.7.rd), contentAlignment = Alignment.Center) {
            Box(Modifier.size(2.15.rd).clip(CircleShape).background(p.accentStrong).press(onClick = onSubmit), contentAlignment = Alignment.Center) {
                SvgIcon(Icons.Forward, 1.15.rd, Color.White)
            }
        }
    }
}

/** .online-filter: a pill with the name and a small count; accent outline when chosen. */
@Composable
private fun OnlineFilter(title: String, count: String, active: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    val color = if (active) p.accentStrong else p.muted
    Row(
        Modifier.box(0.dp, p.paperStrong, pill = true, border = if (active) p.accentStrong else p.line)
            .press(onClick = onClick).padding(horizontal = 0.7.rd, vertical = 0.45.rd),
        horizontalArrangement = Arrangement.spacedBy(0.45.rd),
    ) {
        T(title, 1.rsp, color, weight = 750, maxLines = 1, modifier = Modifier.alignByBaseline())
        T(count, 0.68.rsp, color.copy(alpha = color.alpha * 0.75f), weight = 750, maxLines = 1, modifier = Modifier.alignByBaseline())
    }
}

/** .online-indicator: a green dot and "Online". */
@Composable
fun OnlineIndicator() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.padding(end = 0.3.rd).size(0.45.rd).clip(CircleShape).background(Online))
        T("Online", 0.76.rsp, Online, weight = 800)
    }
}

/** .skeleton-row */
@Composable
fun Skeleton(modifier: Modifier = Modifier) {
    val p = LocalPwa.current
    Spacer(modifier.fillMaxWidth().height(4.2.rd).box(0.8.rd, mix(p.paperStrong, 0.8f)))
}

/** .hadith-row */
@Composable
private fun HadithRow(h: Hadith, modifier: Modifier, onClick: () -> Unit) {
    val p = LocalPwa.current
    val where = listOfNotNull(h.book?.title, h.chapter?.title).filter { it.isNotBlank() }.joinToString(" | ").ifBlank { h.narrator.orEmpty() }
    Box(modifier.fillMaxWidth().heightIn(min = 5.rd).box(0.65.rd, p.paperStrong).press(onClick = onClick)) {
        Column(
            Modifier.fillMaxWidth().padding(start = 0.9.rd, end = 2.7.rd, top = 0.8.rd, bottom = 0.8.rd),
            verticalArrangement = Arrangement.spacedBy(0.2.rd),
        ) {
            T("${h.collection.title} ${h.displayNumber}", 0.76.rsp, p.accentStrong, weight = 850)
            T(h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.title, 0.95.rsp, p.ink, weight = 700, lineHeight = 1.35)
            T(where, 0.833.rsp, p.muted, maxLines = 1)
        }
        SvgIcon(Icons.Next, 1.15.rd, p.accentStrong, modifier = Modifier.align(Alignment.CenterEnd).padding(end = 0.85.rd))
    }
}

/** The website's hadith page (renderHadith). */
@Composable
fun HadithDetailScreen(nav: NavHostController, id: String) {
    val p = LocalPwa.current
    val s by FortressApp.instance.settings.state.collectAsStateWithLifecycle()
    var hadith by remember { mutableStateOf<Hadith?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val uri = LocalUriHandler.current
    LaunchedEffect(id) { try { hadith = Api.hadithById(id) } catch (e: Exception) { error = e.message ?: "Hadith unavailable" } }
    val h = hadith
    val bar = if (h == null) Bar("Hadith Library", "Bukhari, Muslim, and Tirmidhi - online")
    else Bar("${h.collection.title} ${h.displayNumber}", h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.book?.title ?: h.title)
    val fs = s.fontScale
    val arabicScale = if (s.largeArabic) 1.16f else 1f
    WebLazyPage(bar, maxWidth = 46.rd, bottom = 1.5.rd) {
        item { ModeSwitch("hadith") }
        item {
            // .inline-back
            Row(
                Modifier.press { nav.popBackStack() }.padding(vertical = 0.4.rd),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(0.35.rd),
            ) {
                SvgIcon(Icons.Previous, 1.15.rd, p.accentStrong)
                T("Results", 1.rsp, p.accentStrong, weight = 800)
            }
        }
        when {
            error != null -> item { EmptyState(error!!) }
            h == null -> items(3) { Skeleton(Modifier.padding(bottom = 0.55.rd)) }
            else -> item {
                Column {
                    Column(Modifier.padding(top = 0.45.rd, bottom = 0.9.rd)) {
                        T("${h.collection.title} ${h.displayNumber}", 0.8.rsp, p.accentStrong, weight = 850)
                        T(h.chapter?.title?.takeIf { it.isNotBlank() } ?: h.title, 1.22.rsp, p.ink, Modifier.padding(top = 0.3.rd), weight = 700, lineHeight = 1.35)
                    }
                    // .hadith-metadata: a two-column grid between two rules
                    Column(Modifier.fillMaxWidth()) {
                        Spacer(Modifier.fillMaxWidth().height(1.dp).background(p.line))
                        Row(Modifier.fillMaxWidth()) {
                            Meta("Book", h.book?.title?.takeIf { it.isNotBlank() } ?: "Not specified", Modifier.weight(1f))
                            Meta("Narrator", h.narrator?.takeIf { it.isNotBlank() } ?: "Not specified", Modifier.weight(1f))
                        }
                        Row(Modifier.fillMaxWidth()) {
                            Meta("Grade", h.grade?.value?.takeIf { it.isNotBlank() } ?: "Not supplied", Modifier.weight(1f))
                            Meta("Verification", h.verificationStatus, Modifier.weight(1f))
                        }
                        Spacer(Modifier.fillMaxWidth().height(1.dp).background(p.line))
                    }
                    // .hadith-text
                    Column(Modifier.padding(vertical = 0.45.rd)) {
                        h.segments.forEach { seg -> Segment(seg.text, seg.kind, "", fs, arabicScale, body = 1.rsp, line = null) }
                    }
                    h.canonicalUrl?.let { url ->
                        T("Open canonical record", 1.rsp, p.accentStrong, Modifier.padding(top = 0.5.rd).press { uri.openUri(url) }, weight = 800)
                    }
                }
            }
        }
    }
}

@Composable
private fun Meta(label: String, value: String, modifier: Modifier) {
    val p = LocalPwa.current
    Column(modifier.padding(horizontal = 0.3.rd, vertical = 0.65.rd)) {
        T(label.uppercase(), 0.7.rsp, p.muted, weight = 800)
        T(value, 0.85.rsp, p.ink, Modifier.padding(top = 0.18.rd))
    }
}
