package org.fortressofmuslim.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

// The PWA's own palette (css/base.css): warm paper, near-black ink, a clear blue accent.
private val Light = lightColorScheme(
    primary = Color(0xFF0D7ABF),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD6ECFA),
    onPrimaryContainer = Color(0xFF075B91),
    secondary = Color(0xFF245D60),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFD5E8E6),
    onSecondaryContainer = Color(0xFF123E41),
    background = Color(0xFFF3F3F0),
    onBackground = Color(0xFF1F211F),
    surface = Color(0xFFF6F6F2),
    onSurface = Color(0xFF1F211F),
    surfaceVariant = Color(0xFFE8E7E1),
    onSurfaceVariant = Color(0xFF62635F),
    surfaceContainer = Color(0xFFFFFFFF),
    surfaceContainerHigh = Color(0xFFFFFFFF),
    outline = Color(0xFFC9C8C1),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF6FB6E8),
    onPrimary = Color(0xFF062B44),
    primaryContainer = Color(0xFF0E3B5A),
    onPrimaryContainer = Color(0xFFB7DCF5),
    secondary = Color(0xFF8FC9C4),
    onSecondary = Color(0xFF0B2D2F),
    secondaryContainer = Color(0xFF1C4447),
    onSecondaryContainer = Color(0xFFD5E8E6),
    background = Color(0xFF080B0D),
    onBackground = Color(0xFFF7F3EA),
    surface = Color(0xFF111518),
    onSurface = Color(0xFFF7F3EA),
    surfaceVariant = Color(0xFF1E2428),
    onSurfaceVariant = Color(0xFFC5BEB1),
    surfaceContainer = Color(0xFF171C20),
    surfaceContainerHigh = Color(0xFF1B2125),
    outline = Color(0xFF3A4247),
)

/** Whether the app is drawing dark right now, for things colour schemes don't cover (tajweed). */
val LocalDarkTheme = staticCompositionLocalOf { false }

@Composable
fun FortressTheme(theme: String, content: @Composable () -> Unit) {
    val dark = when (theme) {
        "dark" -> true
        "light" -> false
        else -> isSystemInDarkTheme()
    }
    val scheme = when {
        theme == "dynamic" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (isSystemInDarkTheme()) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        dark -> Dark
        else -> Light
    }
    val isDark = if (theme == "dynamic") isSystemInDarkTheme() else dark
    androidx.compose.runtime.CompositionLocalProvider(LocalDarkTheme provides isDark) {
        MaterialTheme(colorScheme = scheme, content = content)
    }
}
