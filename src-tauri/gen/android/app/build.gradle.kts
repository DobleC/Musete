import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

val keystoreProperties = Properties().apply {
    val propFile = rootProject.file("keystore.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

val hasReleaseKeystore = keystoreProperties.getProperty("storeFile")?.isNotBlank() == true

android {
    compileSdk = 36
    ndkVersion = "26.3.11579264"
    namespace = "com.musete.app"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "true"
        applicationId = "com.musete.app"
        minSdk = 24
        targetSdk = 36
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "2").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.1.1")
        ndk {
            abiFilters += listOf("arm64-v8a")
        }
    }
    signingConfigs {
        if (hasReleaseKeystore) {
            create("release") {
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
            }
        }
    }
    buildTypes {
        getByName("debug") {
            applicationIdSuffix = ".debug"
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            signingConfig = if (hasReleaseKeystore) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
            isMinifyEnabled = true
            ndk {
                debugSymbolLevel = "FULL"
            }
            proguardFiles(
                *fileTree(".") { include("**/*.pro") }
                    .plus(getDefaultProguardFile("proguard-android-optimize.txt"))
                    .toList().toTypedArray()
            )
        }
    }
    kotlinOptions {
        jvmTarget = "1.8"
    }
    buildFeatures {
        buildConfig = true
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.6.1")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.android.material:material:1.8.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = "tauri.build.gradle.kts")

afterEvaluate {
    tasks.findByName("packageArm64ReleaseBundle")?.doLast {
        val unstrippedSo = rootProject.file("../../target/aarch64-linux-android/release/libmusete_lib.so")
        val bundleFile = layout.buildDirectory.file("intermediates/intermediary_bundle/arm64Release/packageArm64ReleaseBundle/intermediary-bundle.aab").get().asFile
        if (unstrippedSo.exists() && bundleFile.exists()) {
            val dbgDir = layout.buildDirectory.dir("tmp/native_debug_symbols/BUNDLE-METADATA/com.android.tools.build.debugsymbols/arm64-v8a").get().asFile
            dbgDir.mkdirs()
            val dbgFile = File(dbgDir, "libmusete_lib.so.dbg")
            val ndkDir = android.ndkDirectory
            val isWin = org.apache.tools.ant.taskdefs.condition.Os.isFamily(org.apache.tools.ant.taskdefs.condition.Os.FAMILY_WINDOWS)
            val objcopyName = if (isWin) "llvm-objcopy.exe" else "llvm-objcopy"
            val objcopy = ndkDir.walkTopDown().firstOrNull { it.name == objcopyName }
            if (objcopy != null) {
                exec {
                    commandLine(objcopy.absolutePath, "--only-keep-debug", unstrippedSo.absolutePath, dbgFile.absolutePath)
                }
            } else {
                unstrippedSo.copyTo(dbgFile, overwrite = true)
            }
            ant.withGroovyBuilder {
                "zip"("destfile" to bundleFile.absolutePath, "update" to true) {
                    "fileset"("dir" to layout.buildDirectory.dir("tmp/native_debug_symbols").get().asFile.absolutePath)
                }
            }
        }
    }
}
