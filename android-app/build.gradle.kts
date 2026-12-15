// Plugins are applied in each module rather than declared here. :app is only part of the build where
// the Android SDK is installed (see settings.gradle.kts), and declaring the Android Gradle Plugin at
// the root would make every build, :core-only ones included, need Google's Maven repository.
