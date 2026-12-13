plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
}

// The app bundles the very same content files the PWA serves, copied from pwa-website/data at build
// time, so a corrected dua or translation reaches both apps from one change.
val pwaData = rootProject.layout.projectDirectory.dir("../pwa-website/data")
val contentDir = layout.buildDirectory.dir("generated/pwaContent")
val pwaSite = rootProject.layout.projectDirectory.dir("../pwa-website")
val copyPwaContent by tasks.registering(Sync::class) {
    into(contentDir)
    from(pwaData) {
        include("duas.json", "dua-audio.json", "hijri-events.json", "quran/*.json")
        into("content")
    }
    // The home cards and logo are the website's own artwork, drawn from the same SVG files.
    from(pwaSite.dir("assets/cards/living/still")) {
        include("*.svg")
        into("art/cards")
    }
    // Artwork animation: Optimized plays the living cards, Full their richer versions (art-motion.js).
    from(pwaSite.dir("assets/cards/living")) {
        include("*.svg")
        into("art/cards-living")
    }
    from(pwaSite.dir("assets/cards/living/full")) {
        include("*.svg")
        into("art/cards-full")
    }
    from(pwaSite.dir("icons")) {
        include("logo.svg")
        into("art")
    }
}

// versionCode comes from CI's run number so every build installs over the last one.
val ciBuild = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "org.fortressofmuslim.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.fortressofmuslim.app"
        minSdk = 26
        targetSdk = 36
        versionCode = ciBuild
        versionName = "0.1.0"
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    sourceSets["main"].assets.srcDir(contentDir)

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
    }

    packaging {
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }

    testOptions {
        // Robolectric needs the merged resources and assets to render screens for screenshots.
        unitTests.isIncludeAndroidResources = true
        unitTests.all {
            val shots = System.getenv("SCREENSHOTS")
            if (shots.isNullOrBlank()) it.exclude("**/ScreensTest*") else it.environment("SCREENSHOTS", shots)
        }
    }

    lint {
        // Lint runs in CI and its report is uploaded; it shouldn't block a test build.
        abortOnError = false
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
        optIn.add("androidx.compose.material3.ExperimentalMaterial3Api")
    }
}

tasks.named("preBuild") { dependsOn(copyPwaContent) }

dependencies {
    implementation(project(":core"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.navigation.compose)

    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    implementation(libs.compose.material.icons)
    implementation(libs.androidsvg)
    implementation(libs.compose.ui.tooling.preview)
    debugImplementation(libs.compose.ui.tooling)

    implementation(libs.media3.exoplayer)
    implementation(libs.media3.session)
    implementation(libs.work.runtime)
    implementation(libs.datastore.preferences)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.coroutines.guava)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.core)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.test.manifest)
}

tasks.withType<Test>().configureEach {
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
