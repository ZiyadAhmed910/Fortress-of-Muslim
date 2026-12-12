package org.fortressofmuslim.app.data

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.fortressofmuslim.core.QuranAudio
import java.net.HttpURLConnection
import java.net.URL

/**
 * GET /v1/app-config, read once per launch like the PWA (js/app-config.js). Today it carries one
 * setting: where recitation plays from, so the Admin Console can move every phone without a
 * release. Offline, or on any failure, the last value stands.
 */
class AppConfigRepository(context: Context, @Suppress("unused") private val scope: CoroutineScope) {
    private val prefs = context.getSharedPreferences("app_config", Context.MODE_PRIVATE)

    val audioSource: String get() = prefs.getString(KEY, "own").takeIf { it == "own" || it == "external" } ?: "own"

    suspend fun refresh() = withContext(Dispatchers.IO) {
        runCatching {
            val connection = URL("${QuranAudio.API_BASE}/v1/app-config").openConnection() as HttpURLConnection
            connection.connectTimeout = 10_000
            connection.readTimeout = 10_000
            connection.setRequestProperty("Accept", "application/json")
            try {
                if (connection.responseCode != 200) return@runCatching
                val body = connection.inputStream.bufferedReader().use { it.readText() }
                val value = Json.parseToJsonElement(body).jsonObject["data"]?.jsonObject?.get("audioSource")?.jsonPrimitive?.content
                if (value == "own" || value == "external") prefs.edit().putString(KEY, value).apply()
            } finally {
                connection.disconnect()
            }
        }
    }

    private companion object { const val KEY = "audioSource" }
}
