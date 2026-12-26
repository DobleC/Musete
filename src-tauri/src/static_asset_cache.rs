use axum::{
    body::{Body, Bytes},
    http::{header, HeaderMap, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
};
use flate2::{write::GzEncoder, Compression};
use std::{
    collections::HashMap,
    io::Write,
    path::{Component, Path, PathBuf},
    sync::Arc,
};
use tokio::sync::RwLock;

pub type EmbeddedAssetResolver = Arc<dyn Fn(&str) -> Option<(Vec<u8>, String)> + Send + Sync>;

#[derive(Clone)]
pub struct CachedAsset {
    pub raw: Bytes,
    pub gzip: Option<Bytes>,
    pub mime: String,
    pub etag: String,
}

#[derive(Clone, Default)]
pub struct StaticAssetCache {
    entries: Arc<RwLock<HashMap<String, CachedAsset>>>,
}

impl StaticAssetCache {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn resolve(
        &self,
        static_dir: &Path,
        embedded: &Option<EmbeddedAssetResolver>,
        req_path: &str,
    ) -> Option<CachedAsset> {
        if let Some(found) = self.entries.read().await.get(req_path).cloned() {
            return Some(found);
        }

        let (raw_vec, mime) = load_raw_asset(static_dir, embedded, req_path).await?;
        let etag = compute_fnv_etag(&raw_vec);
        let gzip = if is_compressible_mime(&mime) && raw_vec.len() >= 256 {
            compress_gzip(&raw_vec).map(Bytes::from)
        } else {
            None
        };
        let asset = CachedAsset {
            raw: Bytes::from(raw_vec),
            gzip,
            mime,
            etag,
        };
        self.entries
            .write()
            .await
            .insert(req_path.to_string(), asset.clone());
        Some(asset)
    }
}

pub fn has_file_extension(req_path: &str) -> bool {
    let last_segment = req_path.rsplit('/').next().unwrap_or(req_path);
    last_segment.contains('.')
}

pub fn build_cached_asset_response(
    asset: CachedAsset,
    req_headers: &HeaderMap,
    target_path: &str,
    must_revalidate: bool,
) -> Response {
    if !must_revalidate {
        if let Some(inm) = req_headers
            .get(header::IF_NONE_MATCH)
            .and_then(|v| v.to_str().ok())
        {
            if inm.split(',').any(|tag| tag.trim() == asset.etag) {
                return build_not_modified_response(&asset.etag, target_path);
            }
        }
    }

    let cache_ctrl = if must_revalidate {
        "no-cache, no-store, must-revalidate"
    } else if target_path.starts_with("/assets/") {
        "public, max-age=31536000, immutable"
    } else {
        "public, max-age=86400"
    };

    let accepts_gzip = req_headers
        .get(header::ACCEPT_ENCODING)
        .and_then(|v| v.to_str().ok())
        .map(|enc| enc.split(',').any(|part| part.trim().starts_with("gzip")))
        .unwrap_or(false);

    let mut builder = Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, asset.mime.as_str())
        .header(header::CACHE_CONTROL, cache_ctrl)
        .header(header::ETAG, asset.etag.as_str())
        .header(header::VARY, "Accept-Encoding")
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff")
        .header(header::X_FRAME_OPTIONS, "DENY");

    let body_bytes = match (&asset.gzip, accepts_gzip) {
        (Some(gz), true) => {
            builder = builder.header(header::CONTENT_ENCODING, HeaderValue::from_static("gzip"));
            gz.clone()
        }
        _ => asset.raw,
    };

    builder
        .body(Body::from(body_bytes))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

fn build_not_modified_response(etag: &str, target_path: &str) -> Response {
    let cache_ctrl = if target_path.starts_with("/assets/") {
        "public, max-age=31536000, immutable"
    } else {
        "public, max-age=86400"
    };
    Response::builder()
        .status(StatusCode::NOT_MODIFIED)
        .header(header::ETAG, etag)
        .header(header::CACHE_CONTROL, cache_ctrl)
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff")
        .body(Body::empty())
        .unwrap_or_else(|_| StatusCode::NOT_MODIFIED.into_response())
}

fn infer_mime_type(req_path: &str) -> &'static str {
    match req_path.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "svg" => "image/svg+xml",
        "woff2" => "font/woff2",
        "webmanifest" => "application/manifest+json; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

fn is_compressible_mime(mime: &str) -> bool {
    mime.starts_with("text/")
        || mime.starts_with("application/javascript")
        || mime.starts_with("image/svg+xml")
        || mime.starts_with("application/manifest+json")
        || mime.starts_with("application/json")
}

fn safe_join_static_path(base: &Path, req_path: &str) -> Option<PathBuf> {
    let trimmed = req_path.trim_start_matches('/');
    let mut joined = base.to_path_buf();
    for comp in Path::new(trimmed).components() {
        match comp {
            Component::Normal(part) => joined.push(part),
            _ => return None,
        }
    }
    Some(joined)
}

async fn load_raw_asset(
    static_dir: &Path,
    embedded: &Option<EmbeddedAssetResolver>,
    req_path: &str,
) -> Option<(Vec<u8>, String)> {
    if let Some(disk_path) = safe_join_static_path(static_dir, req_path) {
        if let Ok(bytes) = tokio::fs::read(&disk_path).await {
            return Some((bytes, infer_mime_type(req_path).to_string()));
        }
    }

    let resolver = embedded.as_ref()?;
    if let Some(found) = resolver(req_path) {
        return Some(found);
    }
    let trimmed = req_path.trim_start_matches('/');
    if !trimmed.is_empty() {
        return resolver(trimmed);
    }
    None
}

fn compress_gzip(raw: &[u8]) -> Option<Vec<u8>> {
    let mut encoder = GzEncoder::new(Vec::new(), Compression::default());
    encoder.write_all(raw).ok()?;
    encoder.finish().ok()
}

fn compute_fnv_etag(bytes: &[u8]) -> String {
    let mut hash: u64 = 0xcbf29ce484222325;
    for &b in bytes {
        hash ^= u64::from(b);
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("\"{:016x}-{:x}\"", hash, bytes.len())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn caches_embedded_assets_serves_gzip_etag_304_and_security_headers() {
        let cache = StaticAssetCache::new();
        let js_payload = "const mus = 'cerdos y pitos';\n".repeat(32).into_bytes();
        let js_len = js_payload.len();
        let resolver: EmbeddedAssetResolver = Arc::new(move |path| match path {
            "/assets/index-hash123.js" => Some((
                js_payload.clone(),
                "application/javascript; charset=utf-8".into(),
            )),
            "/index.html" => Some(("<!doctype html><html></html>".into(), "text/html".into())),
            _ => None,
        });
        let embedded = Some(resolver);
        let empty_dir = std::env::temp_dir().join("musete-nonexistent-static-test");

        let asset = cache
            .resolve(&empty_dir, &embedded, "/assets/index-hash123.js")
            .await
            .expect("asset should resolve");
        assert!(asset.gzip.as_ref().expect("gzip present").len() < js_len);

        let mut gzip_headers = HeaderMap::new();
        gzip_headers.insert(header::ACCEPT_ENCODING, HeaderValue::from_static("gzip, br"));
        let res = build_cached_asset_response(
            asset.clone(),
            &gzip_headers,
            "/assets/index-hash123.js",
            false,
        );
        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(res.headers()[header::CONTENT_ENCODING], "gzip");
        assert_eq!(
            res.headers()[header::CACHE_CONTROL],
            "public, max-age=31536000, immutable"
        );
        assert_eq!(res.headers()[header::X_CONTENT_TYPE_OPTIONS], "nosniff");
        assert_eq!(res.headers()[header::X_FRAME_OPTIONS], "DENY");

        let mut conditional_headers = HeaderMap::new();
        conditional_headers.insert(
            header::IF_NONE_MATCH,
            HeaderValue::from_str(&asset.etag).expect("valid etag"),
        );
        let res_304 = build_cached_asset_response(
            asset,
            &conditional_headers,
            "/assets/index-hash123.js",
            false,
        );
        assert_eq!(res_304.status(), StatusCode::NOT_MODIFIED);

        let html_asset = cache
            .resolve(&empty_dir, &embedded, "/index.html")
            .await
            .expect("html should resolve");
        let res_html =
            build_cached_asset_response(html_asset, &HeaderMap::new(), "/index.html", true);
        assert_eq!(
            res_html.headers()[header::CACHE_CONTROL],
            "no-cache, no-store, must-revalidate"
        );
    }
}
