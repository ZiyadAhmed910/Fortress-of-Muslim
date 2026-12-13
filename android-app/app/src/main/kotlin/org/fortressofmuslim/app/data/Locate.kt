package org.fortressofmuslim.app.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.SystemClock
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.os.CancellationSignal
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume

/**
 * A location for prayer times and the qibla, from the platform's own location service, so the app
 * needs no Google Play services. Coarse is plenty: prayer times move about a minute per 15 km.
 *
 * Every allowed provider is asked at once and the first answer wins: asking them one after another
 * could leave the page on "Locating..." for most of a minute before it gave up. Each provider is
 * asked inside runCatching, since one the app may not use (GPS with only approximate access) throws.
 */
object Locate {
    private const val RECENT_MS = 30 * 60 * 1000L
    private const val TAG = "FortressLocate"

    @SuppressLint("MissingPermission")
    suspend fun current(context: Context): Location? {
        val lm = context.getSystemService(LocationManager::class.java) ?: return null
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val candidates = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) add(LocationManager.FUSED_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            if (fine) add(LocationManager.GPS_PROVIDER)
        }
        val providers = candidates.filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }
        Log.i(TAG, "fine=$fine providers=$providers")
        fun lastKnown() = (providers + LocationManager.PASSIVE_PROVIDER)
            .mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            .maxByOrNull { it.elapsedRealtimeNanos }
        // A fix from the last half hour is as good as a new one for prayer times, and instant.
        lastKnown()?.let { if (ageMs(it) < RECENT_MS) return it }
        if (providers.isEmpty()) return lastKnown()
        val fix = withTimeoutOrNull(25_000) {
            coroutineScope {
                val answers = Channel<Location?>(providers.size)
                val jobs = providers.map { provider ->
                    launch {
                        val location = runCatching {
                            suspendCancellableCoroutine<Location?> { cont ->
                                val signal = CancellationSignal()
                                cont.invokeOnCancellation { signal.cancel() }
                                LocationManagerCompat.getCurrentLocation(lm, provider, signal, ContextCompat.getMainExecutor(context)) { cont.resume(it) }
                            }
                        }.onFailure { Log.w(TAG, "$provider failed", it) }.getOrNull()
                        Log.i(TAG, "$provider answered ${location != null}")
                        answers.send(location)
                    }
                }
                var found: Location? = null
                repeat(providers.size) { if (found == null) found = answers.receive() }
                jobs.forEach { it.cancel() }
                found
            }
        }
        return fix ?: lastKnown()
    }

    private fun ageMs(location: Location) = (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000
}
