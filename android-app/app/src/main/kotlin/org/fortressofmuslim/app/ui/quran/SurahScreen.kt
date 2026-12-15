package org.fortressofmuslim.app.ui.quran

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.draw.alpha
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.downloads.Downloads
import org.fortressofmuslim.app.playback.AudioFiles
import org.fortressofmuslim.app.playback.MediaKey
import org.fortressofmuslim.app.playback.WordPlayer
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.app.ui.web.ArabicFamily
import org.fortressofmuslim.app.ui.web.Bar
import org.fortressofmuslim.app.ui.web.Icons
import org.fortressofmuslim.app.ui.web.RoundButton
import org.fortressofmuslim.app.ui.web.SvgIcon
import org.fortressofmuslim.app.ui.web.T
import org.fortressofmuslim.app.ui.web.WebIcon
import org.fortressofmuslim.app.ui.web.WebLazyPage
import org.fortressofmuslim.app.ui.web.WebTextStyle
import org.fortressofmuslim.app.ui.web.box
import org.fortressofmuslim.app.ui.web.isNarrow
import org.fortressofmuslim.app.ui.web.mix
import org.fortressofmuslim.app.ui.web.press
import org.fortressofmuslim.app.ui.web.rd
import org.fortressofmuslim.app.ui.web.rsp
import org.fortressofmuslim.app.ui.web.themeShadow
import org.fortressofmuslim.core.Ayah
import org.fortressofmuslim.core.Tajweed
import org.fortressofmuslim.core.Word
import org.fortressofmuslim.core.arabicNumber

private const val BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"
private val Gold = Color(0xFFD0A215)

private const val PAGE_SIZE = 20

/** The rows WebLazyPage puts before the content: a spacer and the sticky top bar. */
private const val LEAD = 0

/** The website's surah page: header, bismillah, the ayahs, previous/next surah, and the control strip. */
@OptIn(kotlinx.coroutines.FlowPreview::class)
@Composable
fun SurahScreen(nav: NavHostController, number: Int, startAyah: Int) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val context = LocalContext.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    val now by app.player.state.collectAsStateWithLifecycle()
    val surah = remember(number) { app.content.surah(number) }
    val words = remember(number, s.wordByWord) { if (s.wordByWord) app.content.words(number) else null }
    // The surah header is item LEAD; ayah n is item LEAD + 1 + (n - first).
    val list = rememberLazyListState()
    val current = (now.key as? MediaKey.Ayah)?.takeIf { it.surah == number }
    val fs = s.fontScale
    val arabicScale = if (s.largeArabic) 1.16f else 1f

    val downloadName = Downloads.workName(s.reciter, number)
    val progress by remember(downloadName) { Downloads.progress(context, downloadName) }.collectAsStateWithLifecycle(null)
    var savedTick by remember { mutableIntStateOf(0) }
    val saved = remember(s.reciter, number, progress, savedTick) { AudioFiles.savedCount(context, s.reciter, number, surah.ayahCount) }

    // Reading mode Pages: twenty ayahs at a time (quran.js PAGE_SIZE), opening on the page that
    // holds the ayah asked for.
    val paged = s.paginated
    val totalPages = (surah.ayahCount + PAGE_SIZE - 1) / PAGE_SIZE
    var page by rememberSaveable(number) { mutableIntStateOf(if (startAyah > 0) (startAyah.coerceIn(1, surah.ayahCount) - 1) / PAGE_SIZE else 0) }
    val visible = if (paged) surah.ayahs.drop(page * PAGE_SIZE).take(PAGE_SIZE) else surah.ayahs
    val first = visible.firstOrNull()?.n ?: 1
    // Ayah n is item LEAD + 1 + (n - first): the header is item LEAD.
    fun itemOf(ayah: Int, from: Int = first) = LEAD + 1 + (ayah - from)
    val firstNow by rememberUpdatedState(first)
    val scope = rememberCoroutineScope()
    val juzReading = JuzReading.current?.let { n -> app.content.juz.firstOrNull { it.number == n } }
    val nameOf = { n: Int -> app.content.surahInfo(n)?.nameSimple ?: "Surah $n" }

    // quran.js opens on an ayah with scrollIntoView({ block: 'center' }), so the ayah sits in the
    // middle of the page rather than under the sticky top bar.
    LaunchedEffect(number, startAyah) { if (startAyah > 0) list.centerOn(itemOf(startAyah.coerceIn(1, surah.ayahCount)), animate = false) }
    // Follow the recitation: in Pages mode, turn to the page the next ayah is on first.
    LaunchedEffect(current?.ayah, s.autoScroll) {
        val ayah = current?.ayah ?: return@LaunchedEffect
        if (ayah <= 0) return@LaunchedEffect
        var from = firstNow
        if (paged) {
            val target = (ayah - 1) / PAGE_SIZE
            if (target != page) { page = target; from = target * PAGE_SIZE + 1 }
        }
        // quran-audio.js highlightPlaying: scrollIntoView({ block: 'center' }), so the playing ayah
        // sits in the middle of what is visible between the top bar and the player.
        if (s.autoScroll) list.centerOn(itemOf(ayah, from))
    }
    // When the recitation runs on into the next surah, the page follows it there, as the website's
    // reader does (ensureAyahVisible). Only a move away from this surah counts: opening another
    // surah while one is playing elsewhere leaves both where they are. While the app is in the
    // background the state is not collected, so the page catches up when it is looked at again.
    val playingSurah = (now.key as? MediaKey.Ayah)?.surah
    var lastPlayingSurah by remember(number) { mutableIntStateOf(playingSurah ?: 0) }
    LaunchedEffect(playingSurah) {
        val was = lastPlayingSurah
        lastPlayingSurah = playingSurah ?: 0
        val key = now.key as? MediaKey.Ayah ?: return@LaunchedEffect
        if (was == number && key.surah != number) {
            nav.navigate(Routes.surah(key.surah, key.ayah.coerceAtLeast(1))) { popUpTo("surah/{n}?ayah={ayah}") { inclusive = true } }
        }
    }
    // Remember where they are reading, and keep the juz strip on the juz reached.
    LaunchedEffect(number) {
        snapshotFlow { list.firstVisibleItemIndex }.distinctUntilChanged().debounce(1500).collect { index ->
            val ayah = (index - LEAD - 1 + firstNow).coerceIn(1, surah.ayahCount)
            app.settings.setLastRead(number, ayah)
            if (JuzReading.current != null) juzContaining(app.content.juz, number, ayah)?.let { JuzReading.current = it }
        }
    }

    fun shareText(text: String, title: String? = null) {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
        if (title != null) send.putExtra(Intent.EXTRA_TITLE, title)
        context.startActivity(Intent.createChooser(send, null))
    }
    fun ayahText(ayah: Ayah) = "${plainArabic(ayah)}\n\n${ayah.en}\n\n— ${surah.nameSimple} $number:${ayah.n}"

    // Back from the reader stops the recitation, as the website does; the mode switch keeps it playing.
    val leave = { app.player.stopIf { it is org.fortressofmuslim.app.playback.MediaKey.Ayah }; org.fortressofmuslim.app.playback.WordPlayer.release(); nav.popBackStack(); Unit }
    androidx.activity.compose.BackHandler(onBack = leave)
    WebLazyPage(
        Bar(surah.nameSimple, "${surah.nameEnglish} · ${surah.ayahCount} ayahs", back = leave, logo = false),
        state = list,
        bottom = if (now.key is MediaKey.Ayah) 5.4.rd + 7.rd else 5.4.rd,
        overlay = {
            val faved = number in s.favouriteSurahs
            QuranControls(
                previous = if (number > 1) ({ nav.navigate(Routes.surah(number - 1)) { popUpTo("surah/{n}?ayah={ayah}") { inclusive = true } } }) else null,
                next = if (number < 114) ({ nav.navigate(Routes.surah(number + 1)) { popUpTo("surah/{n}?ayah={ayah}") { inclusive = true } } }) else null,
                onPlay = { app.player.playSurah(number, 1) },
                download = when {
                    progress != null -> if ((progress?.total ?: 0) > 0) "${(progress!!.done * 100) / progress!!.total}%" else "0%"
                    else -> "⬇"
                },
                downloaded = progress == null && saved >= surah.ayahCount,
                onDownload = {
                    when {
                        progress != null -> Downloads.cancel(context, downloadName)
                        saved < surah.ayahCount -> Downloads.downloadSurah(context, s.reciter, number)
                    }
                },
                faved = faved,
                onFavourite = { app.settings.toggleFavouriteSurah(number) },
                onShare = { shareText("${surah.nameSimple} (${surah.nameEnglish}) — ${surah.ayahCount} ayahs\nhttps://fortressofmuslim.org/quran/$number", surah.nameSimple) },
                onZoom = { app.settings.setFontScale(fs + it) },
            )
        },
    ) {
        item(key = "header") {
            Column(Modifier.fillMaxWidth()) {
                if (juzReading != null) JuzStrip(juzReading, juzRangeLabel(juzReading, nameOf)) { n ->
                    val juz = app.content.juz.firstOrNull { it.number == n } ?: return@JuzStrip
                    JuzReading.current = n
                    nav.navigate(Routes.surah(juz.start.surah, juz.start.ayah)) { popUpTo("surah/{n}?ayah={ayah}") { inclusive = true } }
                }
                // .surah-header
                Column(Modifier.fillMaxWidth().padding(vertical = 0.9.rd), horizontalAlignment = Alignment.CenterHorizontally) {
                    T(
                        buildAnnotatedString {
                            append(surah.nameSimple)
                            append(" ")
                            withStyle(SpanStyle(color = p.accentStrong, fontFamily = ArabicFamily)) { append(surah.nameArabic) }
                        },
                        1.28.rsp, p.ink, weight = 700, align = TextAlign.Center,
                    )
                    T(
                        "${surah.nameEnglish} · ${surah.ayahCount} ayahs · ${if (surah.revelationPlace == "makkah") "Meccan" else "Medinan"}",
                        0.86.rsp, p.muted, Modifier.padding(top = 0.25.rd), align = TextAlign.Center,
                    )
                }
                if (surah.bismillahPre) {
                    // .surah-bismillah: the line, then its own ▶ Play (the Bismillah, then the surah);
                    // .is-playing tints it while the Bismillah is being recited.
                    val bisPlaying = current?.ayah == 0
                    Column(
                        Modifier.padding(bottom = 1.3.rd)
                            .then(if (bisPlaying) Modifier.bleed(0.5.rd).clip(RoundedCornerShape(0.6.rd)).background(mix(p.accent, 0.16f))
                                .drawBehind { drawRect(p.accentStrong, size = androidx.compose.ui.geometry.Size(3.dp.toPx(), size.height)) }
                            else Modifier.fillMaxWidth())
                            .drawBehind { drawLine(p.line, Offset(0f, size.height - 0.5f), Offset(size.width, size.height - 0.5f), 1.dp.toPx()) }
                            .padding(horizontal = if (bisPlaying) 0.7.rd else 0.dp)
                            .padding(bottom = 1.rd),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(0.5.rd),
                    ) {
                        T(
                            BISMILLAH, (1.5 * fs * arabicScale).rsp, p.ink, Modifier.fillMaxWidth(),
                            align = TextAlign.Center, family = ArabicFamily, style = TextStyle(textDirection = TextDirection.Rtl),
                        )
                        AyahAction("▶ Play", false, onClick = { app.player.playSurah(number, 1) }, description = "Play the Bismillah, then the surah")
                    }
                }
            }
        }
        items(visible, key = { it.n }) { ayah ->
            val key = "$number:${ayah.n}"
            AyahItem(
                number, ayah,
                playing = current?.ayah == ayah.n,
                favourite = key in s.favouriteAyahs,
                last = ayah.n == visible.last().n,
                fs = fs, arabicScale = arabicScale,
                tajweed = s.tajweed,
                translation = s.quranTranslation,
                words = words?.wordsOf(ayah.n),
                onPlay = { app.player.playSurah(number, ayah.n, bismillah = false) },
                onFavourite = { app.settings.toggleFavouriteAyah(number, ayah.n) },
                onCopy = {
                    context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(key, ayahText(ayah)))
                    Toast.makeText(context, "Ayah copied.", Toast.LENGTH_SHORT).show()
                },
                onShare = { shareText(ayahText(ayah)) },
            )
        }
        if (paged) item(key = "pager") {
            Pager(page, totalPages) { target ->
                page = target
                scope.launch { list.scrollToItem(LEAD) }
            }
        }
        item(key = "nav") { SurahNav(number, nav) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AyahItem(
    surah: Int, ayah: Ayah, playing: Boolean, favourite: Boolean, last: Boolean, fs: Float, arabicScale: Float,
    tajweed: Boolean, translation: Boolean, words: List<Word>?,
    onPlay: () -> Unit, onFavourite: () -> Unit, onCopy: () -> Unit, onShare: () -> Unit,
) {
    val p = LocalPwa.current
    val sajdah = ayah.sajdah != null
    // .ayah, then .is-favourite / .has-sajdah / .is-playing, which pull the row out by .5rem each side.
    val tinted = playing || favourite || sajdah
    val background = when {
        playing -> mix(p.accent, 0.16f)
        favourite -> mix(Gold, 0.09f)
        sajdah -> mix(p.accent, 0.08f)
        else -> Color.Transparent
    }
    val radius = if (sajdah && !playing && !favourite) 0.4.rd else 0.6.rd
    Box(Modifier.fillMaxWidth()) {
        Column(
            Modifier
                .then(if (tinted) Modifier.bleed(0.5.rd).clip(RoundedCornerShape(radius)).background(background)
                    .drawBehind { if (playing || sajdah) drawRect(p.accentStrong, size = androidx.compose.ui.geometry.Size(3.dp.toPx(), size.height)) }
                else Modifier.fillMaxWidth())
                .drawBehind { if (!last) drawLine(p.line, Offset(0f, size.height - 0.5f), Offset(size.width, size.height - 0.5f), 1.dp.toPx()) }
                .padding(horizontal = if (tinted) 0.7.rd else 0.2.rd, vertical = 1.1.rd),
            verticalArrangement = Arrangement.spacedBy(0.5.rd),
        ) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                T("$surah:${ayah.n}", 0.76.rsp, p.accentStrong, weight = 800)
                if (sajdah) T(
                    "۩ Sajdah", 0.7.rsp, Color.White, weight = 700,
                    modifier = Modifier.box(0.dp, p.accentStrong, pill = true, border = null).padding(horizontal = 0.5.rd, vertical = 0.15.rd),
                )
            }
            if (!words.isNullOrEmpty()) Words(surah, ayah.n, words, fs) else AyahArabic(ayah, tajweed, fs, arabicScale)
            if (translation) T(ayah.en, (1.02 * fs).rsp, mix(p.ink, 0.88f, p.muted), lineHeight = 1.6)
            Row(horizontalArrangement = Arrangement.spacedBy(0.4.rd)) {
                AyahAction("▶ Play", false, onPlay)
                AyahAction(if (favourite) "★" else "☆", favourite, onFavourite)
                AyahAction("Copy", false, onCopy)
                AyahAction("Share", false, onShare)
            }
        }
    }
}

/** .ayah-arabic: tajweed-coloured Arabic ending in the ringed ayah-number medallion (.ayah-end). */
@Composable
private fun AyahArabic(ayah: Ayah, tajweed: Boolean, fs: Float, arabicScale: Float) {
    val p = LocalPwa.current
    val text: AnnotatedString = remember(ayah.n, ayah.tj, tajweed, p.dark) {
        buildAnnotatedString {
            if (tajweed) {
                Tajweed.parse(ayah.tj).forEach { run ->
                    val c = run.rule?.let { Tajweed.colors[it] }
                    if (c != null) withStyle(SpanStyle(color = Color(0xFF000000 or (if (p.dark) c.second else c.first)))) { append(run.text) }
                    else append(run.text)
                }
            } else append(plainArabic(ayah))
            append(" ")
            appendInlineContent("end", arabicNumber(ayah.n))
        }
    }
    // .ayah-end: a ring 1.75em across at .62em of the ayah text, with .2em either side.
    val ring = 0.62 * 1.75
    val inline = mapOf(
        "end" to InlineTextContent(Placeholder((ring + 0.62 * 0.4).em, ring.em, PlaceholderVerticalAlign.TextCenter)) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Box(
                    Modifier.fillMaxHeight().aspectRatio(1f).border(1.5.dp, p.accentStrong, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    T(arabicNumber(ayah.n), (0.62 * 1.6 * fs * arabicScale).rsp, p.accentStrong, lineHeight = 1.0, align = TextAlign.Center, family = ArabicFamily)
                }
            }
        },
    )
    Text(
        text,
        modifier = Modifier.fillMaxWidth(),
        color = p.ink,
        fontSize = (1.6 * fs * arabicScale).rsp,
        lineHeight = 2.15.em,
        fontFamily = ArabicFamily,
        textAlign = TextAlign.Right,
        inlineContent = inline,
        style = WebTextStyle.merge(TextStyle(textDirection = TextDirection.Rtl)),
    )
}

/** .ayah-words: one .qword per word, Arabic over its English gloss; tapping one plays it. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Words(surah: Int, ayah: Int, words: List<Word>, fs: Float) {
    val p = LocalPwa.current
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(0.3.rd), verticalArrangement = Arrangement.spacedBy(0.3.rd)) {
            words.forEach { w ->
                Column(
                    Modifier.clip(RoundedCornerShape(0.5.rd)).press { WordPlayer.play(surah, ayah, w.position) }
                        .padding(horizontal = 0.45.rd, vertical = 0.3.rd),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(0.1.rd),
                ) {
                    T(w.arabic, (1.35 * fs).rsp, p.ink, lineHeight = 1.9, family = ArabicFamily)
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        T(w.gloss, 0.66.rsp, p.muted, Modifier.widthIn(max = 9.rd), lineHeight = 1.25, align = TextAlign.Center)
                    }
                }
            }
        }
    }
}

/** .ayah-action: a small outlined pill; gold when active. */
@Composable
private fun AyahAction(label: String, active: Boolean, onClick: () -> Unit, description: String? = null) {
    val p = LocalPwa.current
    T(
        label, 0.76.rsp, if (active) Gold else p.muted, weight = 600,
        modifier = Modifier.box(0.dp, Color.Transparent, pill = true, border = if (active) Gold else p.line)
            .then(if (description != null) Modifier.semantics { contentDescription = description } else Modifier)
            .press(onClick = onClick).padding(horizontal = 0.65.rd, vertical = 0.3.rd),
    )
}

/** .surah-nav: the previous and next surah, each with its Arabic name. */
@Composable
private fun SurahNav(number: Int, nav: NavHostController) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val previous = app.content.surahInfo(number - 1)
    val next = app.content.surahInfo(number + 1)
    if (previous == null && next == null) return
    Row(
        Modifier.fillMaxWidth().padding(top = 1.4.rd)
            .drawBehind { drawLine(p.line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx()) }
            .padding(top = 1.rd)
            .height(IntrinsicSize.Min),
        horizontalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        listOf(previous to "Previous", next to "Next").forEachIndexed { i, (info, label) ->
            if (info == null) Spacer(Modifier.weight(1f))
            else {
                val end = i == 1
                Column(
                    Modifier.weight(1f).fillMaxHeight().box(0.7.rd, p.paperStrong)
                        .press { nav.navigate(Routes.surah(info.number)) { popUpTo("surah/{n}?ayah={ayah}") { inclusive = true } } }
                        .padding(horizontal = 0.9.rd, vertical = 0.7.rd),
                    horizontalAlignment = if (end) Alignment.End else Alignment.Start,
                    verticalArrangement = Arrangement.spacedBy(0.1.rd),
                ) {
                    T(label, 0.72.rsp, p.muted)
                    T(info.nameSimple, 0.94.rsp, p.accentStrong, weight = 700, align = if (end) TextAlign.Right else TextAlign.Left)
                    T(info.nameArabic, 0.95.rsp, p.muted, family = ArabicFamily)
                }
            }
        }
    }
}

/** .reader-controls.quran-controls: eight tools in 2.1rem columns (six to a row on narrow phones). */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BoxScope.QuranControls(
    previous: (() -> Unit)?, next: (() -> Unit)?, onPlay: () -> Unit,
    download: String, downloaded: Boolean, onDownload: () -> Unit,
    faved: Boolean, onFavourite: () -> Unit, onShare: () -> Unit, onZoom: (Float) -> Unit,
) {
    val p = LocalPwa.current
    val narrow = isNarrow()
    val column = if (narrow) 2.35.rd else 2.1.rd
    val gap = if (narrow) 0.26.rd else 0.3.rd
    val button = if (narrow) 2.2.rd else 2.45.rd
    val density = androidx.compose.ui.platform.LocalDensity.current
    FlowRow(
        Modifier.align(Alignment.BottomCenter).padding(bottom = 0.7.rd, start = 0.5.rd, end = 0.5.rd)
            .widthIn(max = 28.rd).fillMaxWidth()
            .onSizeChanged { with(density) { PlayerLayout.controlsHeight = it.height.toDp() } }
            .themeShadow(1.4.rd, pill = true)
            .box(1.4.rd, mix(p.paperStrong, 0.9f), pill = true)
            .padding(0.42.rd),
        horizontalArrangement = Arrangement.spacedBy(gap, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(gap),
        maxItemsInEachRow = if (narrow) 6 else 8,
    ) {
        @Composable
        fun tool(enabled: Boolean, onClick: () -> Unit, content: @Composable () -> Unit) {
            Box(Modifier.width(column), contentAlignment = Alignment.Center) {
                RoundButton(button, onClick, enabled, Modifier.wrapContentSize(unbounded = true)) { content() }
            }
        }
        @Composable
        fun icon(i: WebIcon) = SvgIcon(i, 1.35.rd, p.accentStrong, stroke = 2.15f)
        @Composable
        fun glyph(text: String, color: Color = p.accentStrong) = T(text, 1.rsp, color, weight = 800, lineHeight = 1.0, align = TextAlign.Center)
        tool(previous != null, { previous?.invoke() }) { icon(Icons.Previous) }
        tool(next != null, { next?.invoke() }) { icon(Icons.Next) }
        tool(true, onPlay) { icon(Icons.PlayOutline) }
        tool(true, onDownload) { glyph(download, if (downloaded) Gold else p.accentStrong) }
        tool(true, onFavourite) { glyph(if (faved) "★" else "☆", if (faved) Gold else p.accentStrong) }
        tool(true, onShare) { icon(Icons.ShareOutline) }
        tool(true, { onZoom(-0.12f) }) { glyph("A-") }
        tool(true, { onZoom(0.12f) }) { glyph("A+") }
    }
}

/** stripTajweed() in quran.js: the tajweed text with its tags and end numeral taken out. */
private fun plainArabic(ayah: Ayah): String =
    Tajweed.parse(ayah.tj).joinToString("") { it.text }.replace(Regex("\\s+"), " ").trim()

/** A negative CSS margin on both sides: the content is laid out [dx] wider each side and shifted left. */
private fun Modifier.bleed(dx: androidx.compose.ui.unit.Dp): Modifier = layout { measurable, constraints ->
    val extra = dx.roundToPx() * 2
    val width = constraints.maxWidth + extra
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(constraints.maxWidth, placeable.height) { placeable.place(-extra / 2, 0) }
}

/** .juz-strip: which juz is open, above the surah it starts in, with a step either side. */
@Composable
private fun JuzStrip(juz: org.fortressofmuslim.core.Juz, range: String, onGo: (Int) -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 0.7.rd).clip(RoundedCornerShape(0.8.rd)).background(mix(p.accent, 0.12f))
            .padding(horizontal = 0.6.rd, vertical = 0.45.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        RoundButton(2.45.rd, { onGo(juz.number - 1) }, enabled = juz.number > 1) { SvgIcon(Icons.Previous, 1.35.rd, p.accentStrong, stroke = 2.15f) }
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
            T("Juz ${juz.number}", 0.92.rsp, p.accentStrong, weight = 700, align = TextAlign.Center)
            T(range, 0.74.rsp, p.muted, Modifier.padding(top = 0.05.rd), align = TextAlign.Center)
        }
        RoundButton(2.45.rd, { onGo(juz.number + 1) }, enabled = juz.number < 30) { SvgIcon(Icons.Next, 1.35.rd, p.accentStrong, stroke = 2.15f) }
    }
}

/** .ayah-pager: Previous, "Page n of m", Next, under a hairline. */
@Composable
private fun Pager(page: Int, total: Int, onPage: (Int) -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().padding(top = 1.2.rd)
            .drawBehind { drawLine(p.line, Offset(0f, 0.5f), Offset(size.width, 0.5f), 1.dp.toPx()) }
            .padding(top = 1.rd),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.6.rd),
    ) {
        PagerButton("Previous", page > 0) { onPage(page - 1) }
        T("Page ${page + 1} of $total", 0.85.rsp, p.muted, Modifier.weight(1f), align = TextAlign.Center)
        PagerButton("Next", page < total - 1) { onPage(page + 1) }
    }
}

@Composable
private fun PagerButton(text: String, enabled: Boolean, onClick: () -> Unit) {
    val p = LocalPwa.current
    T(
        text, 1.rsp, p.accentStrong, weight = 700, maxLines = 1,
        modifier = Modifier.alpha(if (enabled) 1f else 0.4f).box(0.dp, p.paperStrong, pill = true)
            .press(enabled, onClick).padding(horizontal = 1.rd, vertical = 0.55.rd),
    )
}

/**
 * Scrolls so the item sits in the middle of the part of the list that is not covered: below the
 * top bar and above the bottom padding that the player and the reader controls cover. An
 * item taller than that space lines up its top just under the bar instead.
 */
private suspend fun androidx.compose.foundation.lazy.LazyListState.centerOn(index: Int, animate: Boolean = true) {
    if (layoutInfo.visibleItemsInfo.none { it.index == index }) scrollToItem(index)
    val info = layoutInfo
    val item = info.visibleItemsInfo.firstOrNull { it.index == index } ?: return
    // Offsets count from just below the top bar, which the list's top padding leaves room for.
    val top = 0
    val bottom = info.viewportEndOffset - info.afterContentPadding
    val room = bottom - top
    val delta = if (room <= 0 || item.size >= room) (item.offset - top).toFloat()
        else (item.offset + item.size / 2f) - (top + room / 2f)
    if (delta == 0f) return
    if (animate) animateScrollBy(delta) else scrollBy(delta)
}
