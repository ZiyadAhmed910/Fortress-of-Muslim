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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.platform.LocalContext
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
import org.fortressofmuslim.app.ui.components.rememberSvgArt
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.DuasBottomNav
import org.fortressofmuslim.app.ui.web.DuasPageBottom
import org.fortressofmuslim.app.ui.web.ModeSwitch
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.boxShadow
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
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
    // Pictures on the home screen off: the plain list home (.simple-home) in place of the cards.
    if (!s.advancedUi) { org.fortressofmuslim.app.ui.duas.DuaListScreen(nav, "all", plain = true); return }
    val counts = remember(s.favouriteDuas) { cards.associate { it.key to countLabel(it.key, app.content.duas, s) } }

    WebLazyPage(
        Bar("Fortress of Muslim", "Supplications and remembrances - works offline"),
        bottom = DuasPageBottom,
        overlay = { DuasBottomNav("home") { if (it != "home") nav.navigate(Routes.duas(it)) } },
    ) {
        item(key = "modes") { ModeSwitch("duas") }
        // .advanced-home: at most 32rem wide, padding-top .45rem, a two-column grid with a .85rem gap.
        val rows = listOf(listOf(cards[0])) + cards.drop(1).chunked(2)
        rows.forEachIndexed { i, row ->
            item(key = "cards-$i") {
                Row(
                    Modifier.widthIn(max = 32.rd).fillMaxWidth().padding(top = if (i == 0) 0.45.rd else 0.85.rd),
                    horizontalArrangement = Arrangement.spacedBy(0.85.rd),
                ) {
                    row.forEach { card ->
                        Box(Modifier.weight(1f)) {
                            ArtTile(card, counts[card.key], featured = card.key == "all") { nav.navigate(Routes.duas(card.key)) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ArtTile(card: ArtCard, count: String?, featured: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    val radius = 0.95.rd
    // The artwork is 1200 by 520; tiles crop it to fill, as the website's object-fit: cover does.
    val art = rememberSvgArt("art/cards/${card.art}.svg", if (featured) 1080 else 720, if (featured) 468 else 312)
    Box(
        Modifier.fillMaxWidth()
            .aspectRatio(if (featured) 30f / 13f else 1.65f)
            .then(if (p.dark) Modifier.boxShadow(radius, 12.dp, 28.dp, Color(0x73000000)) else Modifier.boxShadow(radius, 10.dp, 22.dp, Color(0x21373A37)))
            .box(radius, p.paperStrong),
    ) {
        // The art sits inside the 1px border, as an img inside a bordered button does.
        if (art != null) Image(art, null, Modifier.fillMaxSize().padding(1.dp), contentScale = ContentScale.Crop)
        LivingArt(card.art, Modifier.fillMaxSize().padding(1.dp).clip(RoundedCornerShape(radius - 1.dp)))
        // .advanced-card-label: a scrim rising from the bottom edge under white text.
        Column(
            Modifier.align(Alignment.BottomStart).padding(1.dp).fillMaxWidth()
                .background(Brush.verticalGradient(0f to Color(0x00050B16), 0.58f to Color(0x9E050B16), 1f to Color(0xDB050B16)))
                .padding(start = if (featured) 1.05.rd else 0.8.rd, end = if (featured) 1.05.rd else 0.8.rd, top = if (featured) 2.4.rd else 1.6.rd, bottom = if (featured) 0.9.rd else 0.62.rd),
            verticalArrangement = Arrangement.spacedBy(0.12.rd),
        ) {
            T(card.title, if (featured) 1.42.rsp else 1.02.rsp, Color.White, weight = 750, lineHeight = 1.15, letterSpacing = 0.005, maxLines = 1, style = TextStyle(shadow = Shadow(Color(0x73000000), Offset(0f, 1f * density()), 3f * density())))
            T(
                card.sub, if (featured) 0.82.rsp else 0.68.rsp, Color(0xD6FFFFFF), lineHeight = 1.28, maxLines = 2, minLines = if (featured) 1 else 2,
                style = TextStyle(shadow = Shadow(Color(0x80000000), Offset(0f, 1f * density()), 2f * density())),
            )
        }
        if (count != null) {
            T(
                count, if (featured) 0.7.rsp else 0.64.rsp, Color.White, weight = 650, letterSpacing = 0.02,
                modifier = Modifier.align(Alignment.TopEnd).padding(if (featured) 0.7.rd else 0.5.rd)
                    .box(0.dp, Color(0x80050B16), pill = true, border = null).padding(horizontal = 0.5.rd, vertical = 0.16.rd),
            )
        }
        // The whole card is the button; it sits on top so the moving artwork can't take the tap.
        Box(Modifier.matchParentSize().press(onClick = onClick))
    }
}

/**
 * The website's card art, drawn by the phone's browser engine as the website draws it: the living
 * versions move by the CSS inside each SVG, which only a browser plays, and the scenes use masks
 * and patterns the SVG library draws only in part. It sits over the library's picture, which shows
 * until it has loaded. Still (or the device's reduced motion) shows the still versions.
 */
@Composable
private fun LivingArt(name: String, modifier: Modifier) {
    val context = LocalContext.current
    val s by FortressApp.instance.settings.state.collectAsStateWithLifecycle()
    val mode = org.fortressofmuslim.app.ui.more.ArtMotion.effective(context, s.artMotion)
    if (android.os.Build.FINGERPRINT == "robolectric") return
    val folder = when (mode) { "full" -> "cards-full"; "still" -> "cards"; else -> "cards-living" }
    val lifecycle = androidx.lifecycle.compose.LocalLifecycleOwner.current.lifecycle
    var view by remember { mutableStateOf<android.webkit.WebView?>(null) }
    DisposableEffect(lifecycle, view) {
        val web = view
        val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
            when (event) {
                androidx.lifecycle.Lifecycle.Event.ON_PAUSE -> web?.onPause()
                androidx.lifecycle.Lifecycle.Event.ON_RESUME -> web?.onResume()
                else -> {}
            }
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
    androidx.compose.ui.viewinterop.AndroidView(
        factory = { ctx ->
            android.webkit.WebView(ctx).apply {
                setBackgroundColor(android.graphics.Color.TRANSPARENT)
                // Hidden until the picture has loaded, so the still picture underneath shows until then.
                alpha = 0f
                isVerticalScrollBarEnabled = false
                isHorizontalScrollBarEnabled = false
                isClickable = false
                isFocusable = false
                overScrollMode = android.view.View.OVER_SCROLL_NEVER
                settings.javaScriptEnabled = false
                webViewClient = object : android.webkit.WebViewClient() {
                    // The artwork is served from the app's own files under an https address, the way
                    // Android recommends; a file:// page can leave its pictures unloaded.
                    override fun shouldInterceptRequest(v: android.webkit.WebView, request: android.webkit.WebResourceRequest): android.webkit.WebResourceResponse? {
                        val url = request.url
                        if (url.host != ArtHost) return null
                        val asset = url.path.orEmpty().removePrefix("/")
                        // The page asks for a favicon too; answer with nothing rather than a missing file.
                        if (!asset.startsWith("art/")) return android.webkit.WebResourceResponse("text/plain", "utf-8", null)
                        return runCatching {
                            android.webkit.WebResourceResponse("image/svg+xml", "utf-8", v.context.assets.open(asset))
                        }.onFailure { android.util.Log.w("FortressArt", "missing $asset", it) }.getOrNull()
                    }
                    override fun onPageFinished(v: android.webkit.WebView, url: String?) {
                        android.util.Log.i("FortressArt", "loaded $name")
                        v.animate().alpha(1f).setDuration(250).start()
                    }
                    override fun onReceivedError(v: android.webkit.WebView, request: android.webkit.WebResourceRequest, error: android.webkit.WebResourceError) {
                        android.util.Log.w("FortressArt", "error ${request.url}: ${error.description}")
                    }
                }
                view = this
            }
        },
        update = { web ->
            val html = "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width\"></head>" +
                "<body style=\"margin:0;background:transparent;overflow:hidden\">" +
                "<img src=\"https://$ArtHost/art/$folder/$name.svg\" style=\"display:block;width:100vw;height:100vh;object-fit:cover\"></body></html>"
            if (web.tag != html) {
                web.tag = html
                web.alpha = 0f
                web.loadDataWithBaseURL("https://$ArtHost/", html, "text/html", "utf-8", null)
            }
        },
        onRelease = { it.destroy() },
        modifier = modifier,
    )
}

/** The made-up address the card artwork is served under inside the app (never fetched from the internet). */
private const val ArtHost = "appassets.androidplatform.net"

@Composable
private fun density(): Float = androidx.compose.ui.platform.LocalDensity.current.density
