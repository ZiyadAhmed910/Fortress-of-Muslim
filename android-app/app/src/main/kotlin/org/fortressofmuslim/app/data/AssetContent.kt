package org.fortressofmuslim.app.data

import android.content.Context
import org.fortressofmuslim.core.ContentSource

/** The PWA's data folder, bundled under assets/content by the build. */
fun assetContent(context: Context): ContentSource {
    val assets = context.applicationContext.assets
    return ContentSource { path -> assets.open("content/$path").bufferedReader().use { it.readText() } }
}
