package org.fortressofmuslim.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.fortressofmuslim.core.QuranAudio
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

// The parts of the Fortress API the app reads: hadith and Ask. Same requests the PWA makes
// (pwa-website/js/hadith.js and assistant.js).

@Serializable data class Named(val title: String = "", val slug: String = "")
@Serializable data class Grade(val value: String? = null)
@Serializable data class Segment(val kind: String = "", val text: String = "")

@Serializable
data class Hadith(
    val id: String,
    val title: String = "",
    val displayNumber: String = "",
    val collection: Named = Named(),
    val book: Named? = null,
    val chapter: Named? = null,
    val narrator: String? = null,
    val grade: Grade? = null,
    val verificationStatus: String = "",
    val segments: List<Segment> = emptyList(),
    val canonicalUrl: String? = null,
)

@Serializable data class Collection(val slug: String, val title: String, val recordCount: Int = 0)
@Serializable data class Pagination(val nextCursor: String? = null)
@Serializable data class ListMeta(val total: Int? = null)
@Serializable data class HadithPage(val data: List<Hadith> = emptyList(), val pagination: Pagination = Pagination(), val meta: ListMeta = ListMeta())
@Serializable data class CollectionList(val data: List<Collection> = emptyList())
@Serializable data class HadithOne(val data: Hadith)

@Serializable
data class AskSource(
    val index: Int = 0,
    val id: String = "",
    val contentType: String = "",
    val collection: String = "",
    val reference: String = "",
    val arabic: String? = null,
    val translation: String? = null,
    val verificationStatus: String = "",
    val surah: Int? = null,
    val ayah: Int? = null,
)
@Serializable data class AskMeta(val remainingToday: Int? = null, val includesUnverifiedSource: Boolean = false)
@Serializable data class AskAnswer(val answer: String = "", val sources: List<AskSource> = emptyList(), val meta: AskMeta = AskMeta())
@Serializable data class AskResponse(val data: AskAnswer)
@Serializable data class AskTurn(val question: String, val answer: String)
@Serializable data class AskFilters(val contentType: String)
@Serializable data class AskRequest(val question: String, val filters: AskFilters? = null, val history: List<AskTurn> = emptyList())

/** /v1/quran/search: references only; the words come from the copy the app ships. */
@Serializable data class VerseMatch(val surah: Int, val ayah: Int, val surahName: String = "", val surahNameEnglish: String = "")
@Serializable data class VerseMatches(val data: List<VerseMatch> = emptyList())

@Serializable private data class ApiError(val error: ApiErrorBody? = null)
@Serializable private data class ApiErrorBody(val message: String? = null)

class ApiException(message: String) : Exception(message)

object Api {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false }
    private fun enc(v: String) = URLEncoder.encode(v, "UTF-8")

    private suspend fun <T> call(path: String, serializer: KSerializer<T>, body: String? = null): T = withContext(Dispatchers.IO) {
        val conn = (URL(QuranAudio.API_BASE + path).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 60_000
            setRequestProperty("Accept", "application/json")
            if (body != null) {
                requestMethod = "POST"
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
            }
        }
        try {
            if (body != null) conn.outputStream.use { it.write(body.toByteArray()) }
            val code = conn.responseCode
            val text = (if (code in 200..299) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (code !in 200..299) {
                val message = runCatching { json.decodeFromString(ApiError.serializer(), text).error?.message }.getOrNull()
                throw ApiException(message ?: "Fortress API returned $code.")
            }
            json.decodeFromString(serializer, text)
        } catch (e: IOException) {
            throw ApiException("This section needs an internet connection.")
        } finally {
            conn.disconnect()
        }
    }

    suspend fun collections() = call("/v1/collections?type=hadith", CollectionList.serializer()).data

    suspend fun hadith(collection: String, query: String, cursor: String?): HadithPage {
        val params = buildList {
            add("limit=24")
            if (collection.isNotEmpty()) add("collection=${enc(collection)}")
            if (cursor != null) add("cursor=${enc(cursor)}")
            if (query.length >= 2) add("q=${enc(query)}")
        }.joinToString("&")
        return call("/v1/hadith${if (query.length >= 2) "/search" else ""}?$params", HadithPage.serializer())
    }

    suspend fun searchVerses(query: String) = call("/v1/quran/search?q=${enc(query)}&limit=12", VerseMatches.serializer()).data

    suspend fun hadithById(id: String) = call("/v1/hadith/${enc(id)}", HadithOne.serializer()).data

    suspend fun ask(question: String, scope: String?, history: List<AskTurn>): AskAnswer {
        val request = AskRequest(question, scope?.let { AskFilters(it) }, history.takeLast(4))
        return call("/v1/ask", AskResponse.serializer(), json.encodeToString(AskRequest.serializer(), request)).data
    }

    /**
     * The website's /v1/ask/stream: server-sent events (status, sources, delta, replace, done, error),
     * each handed to [onEvent] with its JSON data as it arrives. Throws if the stream cannot be
     * opened, so the caller can fall back to [ask].
     */
    suspend fun askStream(
        question: String, scope: String?, history: List<AskTurn>,
        onEvent: suspend (String, kotlinx.serialization.json.JsonObject) -> Unit,
    ) = withContext(Dispatchers.IO) {
        val request = AskRequest(question, scope?.let { AskFilters(it) }, history.takeLast(4))
        val conn = (URL(QuranAudio.API_BASE + "/v1/ask/stream").openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 90_000
            requestMethod = "POST"
            doOutput = true
            useCaches = false
            setRequestProperty("Accept", "text/event-stream")
            setRequestProperty("Content-Type", "application/json")
        }
        try {
            conn.outputStream.use { it.write(json.encodeToString(AskRequest.serializer(), request).toByteArray()) }
            if (conn.responseCode !in 200..299) throw ApiException("Fortress API returned ${conn.responseCode}.")
            conn.inputStream.bufferedReader().use { reader ->
                var name: String? = null
                var data: String? = null
                while (true) {
                    val line = reader.readLine() ?: break
                    when {
                        line.isEmpty() -> {
                            val n = name; val d = data
                            name = null; data = null
                            if (n == null || d == null) continue
                            val obj = runCatching { json.parseToJsonElement(d) as kotlinx.serialization.json.JsonObject }.getOrNull() ?: continue
                            withContext(Dispatchers.Main) { onEvent(n, obj) }
                            if (n == "done" || n == "error") return@withContext
                        }
                        line.startsWith("event: ") -> name = line.removePrefix("event: ")
                        line.startsWith("data: ") -> data = line.removePrefix("data: ")
                    }
                }
            }
            withContext(Dispatchers.Main) { onEvent("end", kotlinx.serialization.json.JsonObject(emptyMap())) }
        } catch (e: IOException) {
            throw ApiException("This section needs an internet connection.")
        } finally {
            conn.disconnect()
        }
    }

    fun decodeSources(element: kotlinx.serialization.json.JsonElement?): List<AskSource> =
        element?.let { runCatching { json.decodeFromJsonElement(kotlinx.serialization.builtins.ListSerializer(AskSource.serializer()), it) }.getOrNull() }.orEmpty()

    fun decodeMeta(element: kotlinx.serialization.json.JsonElement?): AskMeta? =
        element?.let { runCatching { json.decodeFromJsonElement(AskMeta.serializer(), it) }.getOrNull() }
}
