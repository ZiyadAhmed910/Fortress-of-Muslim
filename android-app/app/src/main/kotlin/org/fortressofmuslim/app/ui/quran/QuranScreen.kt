package org.fortressofmuslim.app.ui.quran

import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.ui.Routes
import org.fortressofmuslim.app.ui.components.AppBar
import org.fortressofmuslim.app.ui.components.ChipToggle
import org.fortressofmuslim.app.ui.components.ModeSwitch
import org.fortressofmuslim.app.ui.components.NumberBadge
import org.fortressofmuslim.app.ui.components.PwaSearchField
import org.fortressofmuslim.app.ui.components.ResumeCard
import org.fortressofmuslim.app.ui.components.RowText
import org.fortressofmuslim.app.ui.components.SectionHead
import org.fortressofmuslim.app.ui.components.StarToggle
import org.fortressofmuslim.app.ui.components.arabicStyle
import org.fortressofmuslim.app.ui.components.groupedRow
import org.fortressofmuslim.app.ui.theme.LocalPwa
import org.fortressofmuslim.core.Search
import org.fortressofmuslim.core.SurahInfo

@Composable
fun QuranScreen(nav: NavHostController) {
    val app = FortressApp.instance
    val p = LocalPwa.current
    val s by app.settings.state.collectAsStateWithLifecycle()
    // The website's two browse modes, plus its Saved toggle (favourite surahs and saved ayahs).
    var byJuz by rememberSaveable { mutableStateOf(false) }
    var savedOnly by rememberSaveable { mutableStateOf(false) }
    var query by rememberSaveable { mutableStateOf("") }
    val surahs = app.content.quranIndex.surahs
    val list = remember(query, savedOnly, s.favouriteSurahs) {
        val base = if (query.isBlank()) surahs else Search.surahs(surahs, query)
        if (savedOnly) base.filter { it.number in s.favouriteSurahs } else base
    }
    val favAyahs = remember(s.favouriteAyahs) {
        s.favouriteAyahs.mapNotNull { key ->
            val (a, b) = key.split(":").mapNotNull { it.toIntOrNull() }.takeIf { it.size == 2 } ?: return@mapNotNull null
            a to b
        }.sortedWith(compareBy({ it.first }, { it.second }))
    }

    Column(Modifier.fillMaxSize()) {
        AppBar("Quran", subtitle = "114 surahs · 6,236 ayahs")
        ModeSwitch("quran")
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 6.dp, bottom = 24.dp),
        ) {
            item { PwaSearchField(query, { query = it; if (it.isNotBlank()) byJuz = false }, "Search surah by name or number") }
            item {
                Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ChipToggle("Surahs", !byJuz, { byJuz = false }, Modifier.weight(1f))
                    ChipToggle("Juz", byJuz, { byJuz = true; query = "" }, Modifier.weight(1f))
                }
            }
            if (byJuz) {
                item { SectionHead("30 juz", Modifier.padding(top = 10.dp)) }
                itemsIndexed(app.content.juz, key = { _, j -> "j${j.number}" }) { i, juz ->
                    val first = app.content.surahInfo(juz.start.surah)
                    Row(
                        Modifier.fillMaxWidth().groupedRow(i == 0, i == app.content.juz.lastIndex)
                            .clickable { nav.navigate(Routes.surah(juz.start.surah, juz.start.ayah)) }
                            .padding(horizontal = 14.dp, vertical = 13.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        NumberBadge("${juz.number}")
                        Spacer(Modifier.width(13.dp))
                        RowText("Juz ${juz.number}", "Starts at ${first?.nameSimple} ${juz.start.surah}:${juz.start.ayah} · ${juz.ayahCount} ayahs", Modifier.weight(1f))
                    }
                }
            } else {
                item {
                    Row(Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("${list.size} surah${if (list.size == 1) "" else "s"}", color = p.muted, fontSize = 14.5.sp, modifier = Modifier.weight(1f))
                        ChipToggle(if (savedOnly) "★ Saved" else "☆ Saved", savedOnly, { savedOnly = !savedOnly })
                    }
                }
                val last = s.lastReadSurah
                if (!savedOnly && query.isBlank() && last != null) item {
                    Box(Modifier.padding(bottom = 10.dp)) {
                        ResumeCard("Continue reading", "${app.content.surahInfo(last)?.nameSimple ?: "Surah $last"} · Ayah ${s.lastReadAyah}") {
                            nav.navigate(Routes.surah(last, s.lastReadAyah))
                        }
                    }
                }
                if (savedOnly && favAyahs.isNotEmpty()) {
                    item { SectionHead("Saved ayahs") }
                    itemsIndexed(favAyahs, key = { _, it -> "a${it.first}:${it.second}" }) { i, (surah, ayah) ->
                        val text = remember(surah, ayah) { app.content.surah(surah).ayahs.getOrNull(ayah - 1)?.en.orEmpty() }
                        Column(
                            Modifier.fillMaxWidth().groupedRow(i == 0, i == favAyahs.lastIndex)
                                .clickable { nav.navigate(Routes.surah(surah, ayah)) }.padding(horizontal = 15.dp, vertical = 12.dp),
                        ) {
                            Text("${app.content.surahInfo(surah)?.nameSimple} $surah:$ayah", color = p.accentStrong, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(text, color = p.ink, fontSize = 14.5.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 3.dp))
                        }
                    }
                    item { SectionHead("Saved surahs", Modifier.padding(top = 12.dp)) }
                }
                itemsIndexed(list, key = { _, it -> it.number }) { i, info ->
                    SurahRow(info, info.number in s.favouriteSurahs, i == 0, i == list.lastIndex, { app.settings.toggleFavouriteSurah(info.number) }) {
                        nav.navigate(Routes.surah(info.number))
                    }
                }
                if (list.isEmpty()) item {
                    Text(
                        if (savedOnly) "No favourite surahs yet. Tap a star to save one." else "No surah matched that search.",
                        color = p.muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(24.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun SurahRow(info: SurahInfo, favourite: Boolean, first: Boolean, last: Boolean, onStar: () -> Unit, onClick: () -> Unit) {
    val p = LocalPwa.current
    Row(
        Modifier.fillMaxWidth().groupedRow(first, last).clickable(onClick = onClick).padding(start = 14.dp, end = 6.dp, top = 12.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        NumberBadge("${info.number}")
        Spacer(Modifier.width(13.dp))
        RowText(info.nameSimple, "${info.nameEnglish} · ${info.ayahCount} ayahs · ${if (info.revelationPlace == "makkah") "Meccan" else "Medinan"}", Modifier.weight(1f))
        Text(info.nameArabic, style = arabicStyle(21.sp).copy(lineHeight = 1.3.em), color = p.accentStrong, modifier = Modifier.padding(horizontal = 8.dp))
        StarToggle(favourite, onStar)
    }
}
