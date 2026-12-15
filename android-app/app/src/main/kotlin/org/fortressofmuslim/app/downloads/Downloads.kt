package org.fortressofmuslim.app.downloads

import android.content.Context
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.coroutines.withContext
import org.fortressofmuslim.app.FortressApp
import org.fortressofmuslim.app.R
import org.fortressofmuslim.app.playback.AudioFiles
import org.fortressofmuslim.core.QuranAudio
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicInteger

data class DownloadProgress(val running: Boolean, val surah: Int, val done: Int, val total: Int)

/**
 * Surah downloads, run by WorkManager so they carry on if the app is closed and resume after a
 * restart. Files already saved are skipped, so a cancelled or interrupted download picks up where
 * it stopped.
 */
object Downloads {
    private const val ALL = "download-all"
    fun workName(reciter: String, surah: Int) = "download-$reciter-$surah"

    fun downloadSurahs(context: Context, reciter: String, surahs: IntArray, name: String) {
        val request = OneTimeWorkRequestBuilder<SurahDownloadWorker>()
            .setInputData(workDataOf(SurahDownloadWorker.RECITER to reciter, SurahDownloadWorker.SURAHS to surahs))
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .addTag("downloads")
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(name, ExistingWorkPolicy.KEEP, request)
    }

    fun downloadSurah(context: Context, reciter: String, surah: Int) =
        downloadSurahs(context, reciter, intArrayOf(surah), workName(reciter, surah))

    fun downloadAll(context: Context, reciter: String) =
        downloadSurahs(context, reciter, IntArray(114) { it + 1 }, "$ALL-$reciter")

    fun cancel(context: Context, name: String) = WorkManager.getInstance(context).cancelUniqueWork(name)

    fun allName(reciter: String) = "$ALL-$reciter"

    fun progress(context: Context, name: String): Flow<DownloadProgress?> =
        WorkManager.getInstance(context).getWorkInfosForUniqueWorkFlow(name).map { infos ->
            val info = infos.firstOrNull { !it.state.isFinished } ?: return@map null
            val p = info.progress
            DownloadProgress(
                running = info.state == WorkInfo.State.RUNNING,
                surah = p.getInt(SurahDownloadWorker.P_SURAH, 0),
                done = p.getInt(SurahDownloadWorker.P_DONE, 0),
                total = p.getInt(SurahDownloadWorker.P_TOTAL, 0),
            )
        }
}

class SurahDownloadWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    private val app = context.applicationContext as FortressApp

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val reciter = inputData.getString(RECITER) ?: return@withContext Result.failure()
        val surahs = inputData.getIntArray(SURAHS) ?: return@withContext Result.failure()
        val source = app.appConfig.audioSource
        runCatching { setForeground(foregroundInfo("Preparing download", 0, 0)) }

        val jobs = surahs.flatMap { n ->
            val surah = app.content.surah(n)
            AudioFiles.filesFor(applicationContext, reciter, surah).map { (file, ref) -> Triple(n, file, ref) }
        }.distinctBy { it.second.path }
        val missing = jobs.filterNot { it.second.isFile && it.second.length() > 0 }
        val total = jobs.size
        val done = AtomicInteger(total - missing.size)
        val failures = AtomicInteger(0)
        val gate = Semaphore(CONCURRENCY)

        coroutineScope {
            missing.map { (surah, file, ref) ->
                async {
                    gate.withPermit {
                        if (isStopped) return@withPermit
                        val ok = fetch(QuranAudio.ayahUrl(reciter, ref.first, ref.second, source), file) ||
                            fetch(QuranAudio.ayahUrl(reciter, ref.first, ref.second, QuranAudio.otherSource(source)), file)
                        if (!ok) failures.incrementAndGet()
                        val count = done.incrementAndGet()
                        setProgress(workDataOf(P_SURAH to surah, P_DONE to count, P_TOTAL to total))
                        if (count % 10 == 0 || count == total) {
                            runCatching { setForeground(foregroundInfo(label(surahs, surah), count, total)) }
                        }
                    }
                }
            }.awaitAll()
        }
        when {
            isStopped -> Result.failure()
            failures.get() == 0 -> Result.success()
            runAttemptCount < 3 -> Result.retry()
            else -> Result.failure()
        }
    }

    private fun label(surahs: IntArray, current: Int): String {
        val name = app.content.surahInfo(current)?.nameSimple ?: "Surah $current"
        return if (surahs.size > 1) "Downloading the Quran · $name" else "Downloading $name"
    }

    private fun fetch(url: String, target: File): Boolean {
        val temp = File(target.parentFile, target.name + ".part")
        return try {
            target.parentFile?.mkdirs()
            val connection = URL(url).openConnection() as HttpURLConnection
            connection.connectTimeout = 15_000
            connection.readTimeout = 30_000
            try {
                if (connection.responseCode != 200) return false
                connection.inputStream.use { input -> temp.outputStream().use { input.copyTo(it) } }
            } finally {
                connection.disconnect()
            }
            temp.length() > 0 && temp.renameTo(target)
        } catch (_: IOException) {
            temp.delete()
            false
        }
    }

    override suspend fun getForegroundInfo(): ForegroundInfo = foregroundInfo("Downloading recitation", 0, 0)

    private fun foregroundInfo(title: String, done: Int, total: Int): ForegroundInfo {
        val notification = NotificationCompat.Builder(applicationContext, FortressApp.CHANNEL_DOWNLOADS)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(if (total > 0) "$done of $total files" else null)
            .setProgress(total, done, total == 0)
            .setOngoing(true)
            .setSilent(true)
            .build()
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ForegroundInfo(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else {
            ForegroundInfo(NOTIFICATION_ID, notification)
        }
    }

    companion object {
        const val RECITER = "reciter"
        const val SURAHS = "surahs"
        const val P_SURAH = "surah"
        const val P_DONE = "done"
        const val P_TOTAL = "total"
        private const val CONCURRENCY = 5
        private const val NOTIFICATION_ID = 4101
    }
}
