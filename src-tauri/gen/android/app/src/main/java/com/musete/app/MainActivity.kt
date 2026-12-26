package com.musete.app

import android.annotation.SuppressLint
import android.content.Context
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.view.WindowManager
import java.io.File

class MainActivity : TauriActivity() {
    private var cpuWakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null
    private var multicastLock: WifiManager.MulticastLock? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        syncNetworkLocksForLifecycle(inForeground = true)
    }

    override fun onResume() {
        super.onResume()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        syncNetworkLocksForLifecycle(inForeground = true)
    }

    override fun onPause() {
        syncNetworkLocksForLifecycle(inForeground = false)
        super.onPause()
    }

    override fun onStop() {
        syncNetworkLocksForLifecycle(inForeground = false)
        super.onStop()
    }

    override fun onDestroy() {
        releaseNetworkLocks()
        super.onDestroy()
    }

    private fun isLanHostActive(): Boolean {
        return runCatching {
            File(applicationContext.cacheDir, "musete_lan_host.active").exists() ||
                File(applicationContext.filesDir, "musete_lan_host.active").exists()
        }.getOrDefault(false)
    }

    private fun syncNetworkLocksForLifecycle(inForeground: Boolean) {
        if (isLanHostActive()) {
            ensureNetworkLocks(includeCpuAndWifi = true)
        } else if (inForeground) {
            releaseCpuAndWifiLocks()
            ensureNetworkLocks(includeCpuAndWifi = false)
        } else {
            releaseNetworkLocks()
        }
    }

    @SuppressLint("WakelockTimeout")
    private fun ensureNetworkLocks(includeCpuAndWifi: Boolean) {
        runCatching {
            if (includeCpuAndWifi) {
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

            if (includeCpuAndWifi) {
                if (wifiLock == null) {
                    @Suppress("DEPRECATION")
                    val lockMode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                    } else {
                        WifiManager.WIFI_MODE_FULL_HIGH_PERF
                    }
                    wifiLock = wifiManager.createWifiLock(lockMode, "musete:lan_host_wifi_lock").apply {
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

    private fun releaseCpuAndWifiLocks() {
        runCatching {
            if (cpuWakeLock?.isHeld == true) {
                cpuWakeLock?.release()
            }
            if (wifiLock?.isHeld == true) {
                wifiLock?.release()
            }
        }
    }

    private fun releaseNetworkLocks() {
        releaseCpuAndWifiLocks()
        runCatching {
            if (multicastLock?.isHeld == true) {
                multicastLock?.release()
            }
        }
    }
}
