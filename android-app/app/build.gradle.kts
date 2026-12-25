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
    // The lock-screen picture for each surah (website #19), bundled so it shows with no connection.
    from(pwaSite.dir("assets/surah-art")) {
        include("*.jpg")
        into("art/surah")
    }
    from(pwaSite.dir("icons")) {
        include("logo.svg")
        into("art")
    }
}

// The card pictures drawn by Chrome, as the website shows them, from the same still SVGs. The SVG
// library on the phone draws only the skies of these scenes (no masks, patterns or most shapes),
// so the app shows these pictures and keeps the library only for when Chrome isn't installed.
val cardArtDir = layout.buildDirectory.dir("generated/cardArt")
val renderCardArt by tasks.registering {
    val src = pwaSite.dir("assets/cards/living/still")
    inputs.dir(src)
    outputs.dir(cardArtDir)
    doLast {
        val out = cardArtDir.get().dir("art/cards-png").asFile
        out.deleteRecursively(); out.mkdirs()
        val path = System.getenv("PATH").orEmpty().split(File.pathSeparator)
        val chrome = listOf("google-chrome", "google-chrome-stable", "chromium", "chromium-browser")
            .firstOrNull { name -> path.any { File(it, name).canExecute() } }
        if (chrome == null) { logger.warn("Chrome not found: the app falls back to drawing the card SVGs itself."); return@doLast }
        src.asFile.listFiles { f -> f.extension == "svg" }!!.sorted().forEach { svg ->
            val png = File(out, svg.nameWithoutExtension + ".png")
            val p = ProcessBuilder(
                chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
                "--force-device-scale-factor=1", "--window-size=1200,520", "--default-background-color=00000000",
                "--screenshot=${png.absolutePath}", svg.toURI().toString(),
            ).redirectErrorStream(true).start()
            p.inputStream.readBytes()
            p.waitFor()
            logger.lifecycle("card art ${png.name}: ${png.length()} bytes")
        }
    }
}

// versionCode comes from CI's run number so every build installs over the last one. The Google Play
// workflow sets VERSION_CODE (and VERSION_NAME) itself, so Play always gets a higher number.
val ciBuild = (System.getenv("VERSION_CODE") ?: System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

// The upload key for Google Play. CI writes the keystore from GitHub secrets and passes its path and
// passwords here; with none set, the release bundle is built unsigned and nothing can be uploaded.
val uploadKeystore = System.getenv("ANDROID_KEYSTORE_PATH")?.takeIf { it.isNotBlank() }

android {
    namespace = "org.fortressofmuslim.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.fortressofmuslim.app"
        minSdk = 26
        targetSdk = 36
        versionCode = ciBuild
        versionName = System.getenv("VERSION_NAME")?.takeIf { it.isNotBlank() } ?: "0.1.0"
    }

    signingConfigs {
        if (uploadKeystore != null) {
            create("upload") {
                storeFile = file(uploadKeystore)
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("ANDROID_KEY_ALIAS")
                keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            signingConfig = signingConfigs.findByName("upload")
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    sourceSets["main"].assets.srcDir(contentDir)
    sourceSets["main"].assets.srcDir(cardArtDir)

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

tasks.named("preBuild") { dependsOn(copyPwaContent, renderCardArt) }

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
    // Google Play: updates and reviews inside the app. They do nothing on a copy not installed from Play.
    implementation(libs.play.app.update)
    implementation(libs.play.review)
    // The Play libraries above bring in androidx.fragment 1.1.0, which Play Console
    // reports as outdated. Ask for a current version so Gradle picks it instead.
    implementation(libs.androidx.fragment)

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
