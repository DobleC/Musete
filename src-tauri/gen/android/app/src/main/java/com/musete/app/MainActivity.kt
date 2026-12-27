package com.musete.app

import android.annotation.SuppressLint
import android.content.Context
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.View
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.File

class MainActivity : TauriActivity() {
    private var appWebView: WebView? = null
    private var cpuWakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null
    private var multicastLock: WifiManager.MulticastLock? = null
    private var isActivityResumed: Boolean = false

    private val lockSyncHandler = Handler(Looper.getMainLooper())
    private val periodicLockSync = object : Runnable {
        override fun run() {
            syncNetworkLocksForLifecycle(inForeground = isActivityResumed)
            if (!isActivityResumed && isLanHostActive()) {
                keepHostWebViewAwakeInBackground()
            }
            lockSyncHandler.postDelayed(this, 2000L)
        }
    }

    override fun onWebViewCreate(webView: WebView) {
        super.onWebViewCreate(webView)
        appWebView = webView
        applySystemBarSafeInsets()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        applySystemBarSafeInsets()
        isActivityResumed = true
        syncNetworkLocksForLifecycle(inForeground = true)
        lockSyncHandler.removeCallbacks(periodicLockSync)
        lockSyncHandler.postDelayed(periodicLockSync, 2000L)
    }

    override fun onResume() {
        super.onResume()
        isActivityResumed = true
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        applySystemBarSafeInsets()
        appWebView?.resumeTimers()
        syncNetworkLocksForLifecycle(inForeground = true)
        lockSyncHandler.removeCallbacks(periodicLockSync)
        lockSyncHandler.postDelayed(periodicLockSync, 2000L)
    }

    override fun onPause() {
        isActivityResumed = false
        super.onPause()
        syncNetworkLocksForLifecycle(inForeground = false)
        if (isLanHostActive()) {
            keepHostWebViewAwakeInBackground()
        }
    }

    override fun onStop() {
        super.onStop()
        syncNetworkLocksForLifecycle(inForeground = false)
        if (isLanHostActive()) {
            keepHostWebViewAwakeInBackground()
        }
    }

    override fun onDestroy() {
        lockSyncHandler.removeCallbacks(periodicLockSync)
        appWebView = null
        releaseNetworkLocks()
        super.onDestroy()
    }

    private fun applySystemBarSafeInsets() {
        runCatching {
            val woodDarkBg = 0xFF16110E.toInt()
            window.decorView.setBackgroundColor(woodDarkBg)
            @Suppress("DEPRECATION")
            window.statusBarColor = woodDarkBg
            @Suppress("DEPRECATION")
            window.navigationBarColor = woodDarkBg

            WindowInsetsControllerCompat(window, window.decorView).apply {
                isAppearanceLightStatusBars = false
                isAppearanceLightNavigationBars = false
            }

            val contentView = findViewById<View>(android.R.id.content) ?: return
            contentView.setBackgroundColor(woodDarkBg)
            ViewCompat.setOnApplyWindowInsetsListener(contentView) { view, windowInsets ->
                val insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
                WindowInsetsCompat.CONSUMED
            }
            ViewCompat.requestApplyInsets(contentView)
        }
    }

    private fun keepHostWebViewAwakeInBackground() {
        runCatching {
            appWebView?.onResume()
            appWebView?.resumeTimers()
        }
    }

    private fun isLanHostActive(): Boolean {
        return runCatching {
            val markerName = "musete_lan_host.active"
            val candidateDirs = listOfNotNull(
                applicationContext.cacheDir,
                applicationContext.externalCacheDir,
                applicationContext.filesDir,
                applicationContext.cacheDir?.let { File(it, "com.musete.app") },
                applicationContext.externalCacheDir?.let { File(it, "com.musete.app") },
                applicationContext.filesDir?.let { File(it, "com.musete.app") }
            )
            candidateDirs.any { dir -> File(dir, markerName).exists() }
        }.getOrDefault(false)
    }

    private fun syncNetworkLocksForLifecycle(inForeground: Boolean) {
        val hosting = isLanHostActive()
        if (hosting) {
            ensureNetworkLocks(includeCpuWakeLock = true, includeLowLatencyWifi = true)
        } else if (inForeground) {
            releaseCpuWakeLock()
            ensureNetworkLocks(includeCpuWakeLock = false, includeLowLatencyWifi = true)
        } else {
            releaseNetworkLocks()
        }
    }

    @SuppressLint("WakelockTimeout")
    private fun ensureNetworkLocks(
        includeCpuWakeLock: Boolean,
        includeLowLatencyWifi: Boolean
    ) {
        runCatching {
            if (includeCpuWakeLock) {
                val powerManager =
                    applicationContext.getSystemService(Context.POWER_SERVICE) as? PowerManager
                if (powerManager != null) {
                    if (cpuWakeLock == null) {
                        cpuWakeLock = powerManager.newWakeLock(
                            PowerManager.PARTIAL_WAKE_LOCK,
                            "musete:lan_host_cpu_lock"
                        ).apply {
                            setReferenceCounted(false)
                        }
                    }
                    if (cpuWakeLock?.isHeld == false) {
                        cpuWakeLock?.acquire()
                    }
                }
            }

            val wifiManager =
                applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
                    ?: return

            if (includeLowLatencyWifi) {
                if (wifiLock == null) {
                    @Suppress("DEPRECATION")
                    val lockMode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                    } else {
                        WifiManager.WIFI_MODE_FULL_HIGH_PERF
                    }
                    wifiLock = wifiManager.createWifiLock(lockMode, "musete:lan_host_wifi_lock")
                        .apply {
                            setReferenceCounted(false)
                        }
                }
                if (wifiLock?.isHeld == false) {
                    wifiLock?.acquire()
                }
            }

            if (multicastLock == null) {
                multicastLock = wifiManager.createMulticastLock("musete:lan_mdns_lock").apply {
                    setReferenceCounted(false)
                }
            }
            if (multicastLock?.isHeld == false) {
                multicastLock?.acquire()
            }
        }
    }

    private fun releaseCpuWakeLock() {
        runCatching {
            if (cpuWakeLock?.isHeld == true) {
                cpuWakeLock?.release()
            }
        }
    }

    private fun releaseNetworkLocks() {
        releaseCpuWakeLock()
        runCatching {
            if (wifiLock?.isHeld == true) {
                wifiLock?.release()
            }
            if (multicastLock?.isHeld == true) {
                multicastLock?.release()
            }
        }
    }
}
