plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

// Kunci rilis hanya dari variabel lingkungan (CI secrets). Tanpa itu, APK ditandatangani dengan kunci debug lokal.
val ks: String? = System.getenv("CLAWD_KEYSTORE")

android {
    namespace = "app.clawdcompanion"
    compileSdk = 35
    defaultConfig { applicationId = "app.clawdcompanion"; minSdk = 26; targetSdk = 35; versionCode = 5; versionName = "1.3.1" }
    signingConfigs { if (ks != null) create("release") { storeFile = file(ks); storePassword = System.getenv("CLAWD_KEYSTORE_PASSWORD"); keyAlias = System.getenv("CLAWD_KEY_ALIAS"); keyPassword = System.getenv("CLAWD_KEY_PASSWORD") } }
    buildTypes { release { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"); signingConfig = signingConfigs.getByName(if (ks != null) "release" else "debug") } }
    // Fitur WhatsApp perlu Akses notifikasi: hanya ikut bila diminta (gradle -Pwa assembleRelease)
    if (project.hasProperty("wa")) sourceSets.getByName("release").manifest.srcFile("src/wa/AndroidManifest.xml")
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = true; checkReleaseBuilds = false }
}
dependencies {
    implementation("androidx.webkit:webkit:1.13.0")
    testImplementation("junit:junit:4.13.2")
}
// Aset web disalin oleh `npm run android:sync`; build gagal jelas bila lupa.
tasks.named("preBuild") { doFirst { check(listOf("index", "pet", "lock").all { file("src/main/assets/www/$it.html").exists() }) { "Aset web belum ada. Jalankan: npm run build && npm run android:sync" } } }
