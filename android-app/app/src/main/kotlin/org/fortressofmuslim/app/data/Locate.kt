package org.fortressofmuslim.app.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.SystemClock
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.os.CancellationSignal
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume

/**
 * A rough location for prayer times and the qibla, from the platform's own location service, so
 * the app needs no Google Play services. Coarse is plenty: prayer times move about a minute per
 * 15 km.
 *
 * Every provider is tried inside runCatching: with only approximate location allowed, asking the
 * GPS provider throws, and that used to end the search without a fix (and without times).
 */
object Locate {
    private const val RECENT_MS = 30 * 60 * 1000L

    @SuppressLint("MissingPermission")
    suspend fun current(context: Context): Location? {
        val lm = context.getSystemService(LocationManager::class.java) ?: return null
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val candidates = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) add(LocationManager.FUSED_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            if (fine) add(LocationManager.GPS_PROVIDER)
            add(LocationManager.PASSIVE_PROVIDER)
        }
        val providers = candidates.filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }
        fun lastKnown() = providers.mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            .maxByOrNull { it.elapsedRealtimeNanos }
        // A fix from the last half hour is as good as a new one for prayer times, and instant.
        lastKnown()?.let { if (ageMs(it) < RECENT_MS) return it }
        for (provider in providers.filter { it != LocationManager.PASSIVE_PROVIDER }) {
            val fix = runCatching {
                withTimeoutOrNull(12_000) {
                    suspendCancellableCoroutine { cont ->
                        val signal = CancellationSignal()
                        cont.invokeOnCancellation { signal.cancel() }
                        LocationManagerCompat.getCurrentLocation(lm, provider, signal, ContextCompat.getMainExecutor(context)) { cont.resume(it) }
                    }
                }
            }.getOrNull()
            if (fix != null) return fix
        }
        return lastKnown()
    }

    private fun ageMs(location: Location) = (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000
}
