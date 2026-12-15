package org.fortressofmuslim.app.store

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability
import com.google.android.play.core.review.ReviewManagerFactory
import kotlinx.coroutines.flow.MutableStateFlow
import java.time.LocalDate

/**
 * Google Play inside the app: a new version downloads in the background while the app is in use
 * (a "flexible" update), then a bar offers to restart into it; and, once someone has used the app
 * on several days, Play's own review card. Both are no-ops on a copy that didn't come from Play.
 */
object PlayStore {
    /** True once a new version has downloaded and only needs a restart. */
    val updateReady = MutableStateFlow(false)

    private var manager: AppUpdateManager? = null
    private val listener = InstallStateUpdatedListener { state ->
        if (state.installStatus() == InstallStatus.DOWNLOADED) updateReady.value = true
    }

    private fun prefs(context: Context) = context.getSharedPreferences("play_store", Context.MODE_PRIVATE)

    /** Looks for an update; offers it at most once every three days if it was turned down. */
    fun checkForUpdate(activity: Activity, launcher: ActivityResultLauncher<IntentSenderRequest>) {
        val m = manager ?: AppUpdateManagerFactory.create(activity.applicationContext).also {
            manager = it
            it.registerListener(listener)
        }
        m.appUpdateInfo.addOnSuccessListener { info ->
            if (info.installStatus() == InstallStatus.DOWNLOADED) {
                updateReady.value = true
                return@addOnSuccessListener
            }
            if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE) return@addOnSuccessListener
            if (!info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) return@addOnSuccessListener
            val prefs = prefs(activity)
            val last = prefs.getLong("updateAsked", 0)
            if (System.currentTimeMillis() - last < 3 * 24 * 3600_000L) return@addOnSuccessListener
            prefs.edit().putLong("updateAsked", System.currentTimeMillis()).apply()
            runCatching { m.startUpdateFlowForResult(info, launcher, AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build()) }
        }
    }

    /** Installs the downloaded update; the app restarts into it. */
    fun restartIntoUpdate() {
        manager?.completeUpdate()
    }

    /**
     * Counts the days the app is opened. On the fifth, Play may show its review card (Play itself
     * decides whether it actually appears, and limits how often).
     */
    fun maybeAskForReview(activity: Activity) {
        val prefs = prefs(activity)
        val today = LocalDate.now().toString()
        if (prefs.getString("lastDay", null) == today) return
        val days = prefs.getInt("days", 0) + 1
        prefs.edit().putString("lastDay", today).putInt("days", days).apply()
        if (days != 5 || prefs.getBoolean("reviewAsked", false)) return
        prefs.edit().putBoolean("reviewAsked", true).apply()
        askForReview(activity, fallbackToStore = false)
    }

    /** Play's review card; from Settings, the store page when the card can't show. */
    fun askForReview(activity: Activity, fallbackToStore: Boolean) {
        val reviews = ReviewManagerFactory.create(activity)
        reviews.requestReviewFlow().addOnCompleteListener { request ->
            if (request.isSuccessful) reviews.launchReviewFlow(activity, request.result)
            else if (fallbackToStore) openStorePage(activity)
        }
    }

    fun openStorePage(context: Context) {
        val id = context.packageName.removeSuffix(".debug")
        val market = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$id")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            context.startActivity(market)
        } catch (_: ActivityNotFoundException) {
            runCatching {
                context.startActivity(
                    Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$id")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                )
            }
        }
    }
}
