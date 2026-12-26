use std::path::{Path, PathBuf};

const APP_IDENTIFIER: &str = "com.musete.app";

const VOLATILE_WEBVIEW_SUBDIRS: [&str; 2] = [
    "Service Worker",
    "CacheStorage",
];

/// Purges volatile Service Worker and HTTP cache folders inside an `EBWebView` profile
/// directory while preserving `Local Storage` (saved player name and match snapshots).
pub fn purge_ebwebview_caches_in_dir(ebwebview_dir: &Path) -> usize {
    let default_profile = ebwebview_dir.join("Default");
    if !default_profile.is_dir() {
        return 0;
    }

    let mut removed = 0;
    for subdir in VOLATILE_WEBVIEW_SUBDIRS {
        let target = default_profile.join(subdir);
        if target.exists() && std::fs::remove_dir_all(&target).is_ok() {
            removed += 1;
        }
    }
    removed
}

/// Runs before `tauri::Builder` spawns `msedgewebview2.exe` so any stale Service Worker
/// previously registered on `http://tauri.localhost` is cleanly removed before navigation.
pub fn purge_stale_webview_service_workers() {
    #[cfg(target_os = "windows")]
    {
        let mut candidate_roots: Vec<PathBuf> = Vec::new();

        if let Some(local_app_data) = std::env::var_os("LOCALAPPDATA") {
            candidate_roots
                .push(PathBuf::from(local_app_data).join(APP_IDENTIFIER).join("EBWebView"));
        }
        if let Some(roaming_app_data) = std::env::var_os("APPDATA") {
            candidate_roots
                .push(PathBuf::from(roaming_app_data).join(APP_IDENTIFIER).join("EBWebView"));
        }
        if let Ok(exe_path) = std::env::current_exe() {
            let mut sidecar = exe_path.into_os_string();
            sidecar.push(".WebView2");
            candidate_roots.push(PathBuf::from(sidecar).join("EBWebView"));
        }

        for ebwebview_dir in candidate_roots {
            let _ = purge_ebwebview_caches_in_dir(&ebwebview_dir);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn purges_service_worker_and_cache_storage_while_preserving_local_storage() {
        let temp_root = std::env::temp_dir().join(format!("musete-wv-test-{}", uuid::Uuid::new_v4()));
        let default_dir = temp_root.join("EBWebView").join("Default");
        let sw_dir = default_dir.join("Service Worker");
        let cache_dir = default_dir.join("CacheStorage");
        let local_storage_dir = default_dir.join("Local Storage");

        std::fs::create_dir_all(&sw_dir).unwrap();
        std::fs::create_dir_all(&cache_dir).unwrap();
        std::fs::create_dir_all(&local_storage_dir).unwrap();
        std::fs::write(sw_dir.join("sw-db"), b"stale").unwrap();
        std::fs::write(local_storage_dir.join("leveldb"), b"keep").unwrap();

        let removed = purge_ebwebview_caches_in_dir(&temp_root.join("EBWebView"));
        assert_eq!(removed, 2);
        assert!(!sw_dir.exists());
        assert!(!cache_dir.exists());
        assert!(local_storage_dir.join("leveldb").is_file());

        let _ = std::fs::remove_dir_all(&temp_root);
    }
}
