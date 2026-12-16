pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "fortress-of-muslim-android"

// :core is plain Kotlin (content models, prayer times, tajweed, audio addresses) and builds anywhere
// with a JDK. :app needs the Android SDK, so it is only included where one is installed -- CI, or a
// machine with Android Studio. That lets the shared logic be built and tested without the SDK.
include(":core")
val hasAndroidSdk = System.getenv("ANDROID_HOME") != null ||
    System.getenv("ANDROID_SDK_ROOT") != null ||
    file("local.properties").let { it.exists() && it.readText().contains("sdk.dir") }
if (hasAndroidSdk) include(":app")
