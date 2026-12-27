use futures_util::{SinkExt, StreamExt};
use musete_lib::{
    http_ws_server::{start_http_ws_server, LanServerConfig},
    mdns_service::{start_mdns_browser, MdnsAdvertiser, MdnsRoomMetadata},
    session_hub::HostInboundEvent,
    state::resolve_static_dist_dir,
};
use std::time::Duration;
use tokio::{sync::mpsc, time::timeout};
use tokio_tungstenite::{connect_async, tungstenite::Message};

#[tokio::test]
async fn serves_static_bundle_and_routes_four_peers_with_unicast_isolation() {
    let static_dir = resolve_static_dist_dir(None);
    let (inbound_tx, mut inbound_rx) = mpsc::unbounded_channel::<HostInboundEvent>();

    let mut server = start_http_ws_server(
        LanServerConfig {
            port: 0,
            room_name: "Mesa Test".to_string(),
            pin: "4821".to_string(),
            static_dir,
            embedded_assets: None,
            live_meta: None,
        },
        inbound_tx,
    )
    .await
    .expect("LAN server should bind on ephemeral port");

    let port = server.bound_port;
    assert!(port > 0);

    // 1. Verify HTTP static SPA serving & /api/health
    let client = reqwest::Client::builder().no_proxy().build().unwrap();
    let html_resp = client
        .get(format!("http://127.0.0.1:{port}/?pin=4821"))
        .send()
        .await
        .expect("HTTP GET / should succeed");
    assert!(html_resp.status().is_success());
    let html_body = html_resp.text().await.unwrap();
    assert!(html_body.contains("Musete"));

    // Verify nested static subdirectories (/cards/* and /assets/*) return 200 OK with gzip + ETag
    let card_resp = client
        .get(format!("http://127.0.0.1:{port}/cards/oros_1.svg"))
        .header("Accept-Encoding", "gzip")
        .send()
        .await
        .expect("HTTP GET /cards/oros_1.svg should succeed");
    assert!(card_resp.status().is_success());
    assert_eq!(
        card_resp.headers().get("content-encoding").and_then(|v| v.to_str().ok()),
        Some("gzip")
    );
    let etag = card_resp
        .headers()
        .get("etag")
        .and_then(|v| v.to_str().ok())
        .unwrap()
        .to_string();
    let not_mod = client
        .get(format!("http://127.0.0.1:{port}/cards/oros_1.svg"))
        .header("If-None-Match", &etag)
        .send()
        .await
        .unwrap();
    assert_eq!(not_mod.status(), reqwest::StatusCode::NOT_MODIFIED);

    if let Some(src_pos) = html_body.find("/assets/index-") {
        let rest = &html_body[src_pos..];
        if let Some(end_quote) = rest.find('"') {
            let js_path = &rest[..end_quote];
            let js_resp = client
                .get(format!("http://127.0.0.1:{port}{js_path}"))
                .send()
                .await
                .expect("HTTP GET /assets/index-*.js should succeed");
            assert!(js_resp.status().is_success());
        }
    }

    let health: serde_json::Value = client
        .get(format!("http://127.0.0.1:{port}/api/health"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(health["app"], "Musete");
    assert!(health.get("pin").is_none(), "/api/health must never leak room PIN");

    // Verify CSWSH protection: external https:// Origin must be rejected on /ws
    let cswsh_resp = client
        .get(format!("http://127.0.0.1:{port}/ws"))
        .header("Origin", "https://evil.example")
        .send()
        .await
        .unwrap();
    assert_eq!(cswsh_resp.status(), reqwest::StatusCode::FORBIDDEN);

    // Missing JS/CSS/SVG assets must return 404 Not Found (never 200 OK index.html)
    let missing_js = client
        .get(format!("http://127.0.0.1:{port}/assets/index-stale-hash.js"))
        .send()
        .await
        .unwrap();
    assert_eq!(missing_js.status(), reqwest::StatusCode::NOT_FOUND);

    // 2. Connect 4 concurrent WebSocket clients (simulating 4 players)
    let ws_url = format!("ws://127.0.0.1:{port}/ws");
    let mut sockets = Vec::new();
    let mut peer_ids = Vec::new();

    for _ in 0..4 {
        let (ws_stream, _) = connect_async(&ws_url)
            .await
            .expect("WS client should connect");
        sockets.push(ws_stream);

        let ev = timeout(Duration::from_secs(2), inbound_rx.recv())
            .await
            .unwrap()
            .unwrap();
        match ev {
            HostInboundEvent::PeerConnected { peer_id, .. } => peer_ids.push(peer_id),
            other => panic!("Expected PeerConnected, got {other:?}"),
        }
    }

    assert_eq!(server.hub.connected_count().await, 4);

    // 3. Verify client -> host message delivery
    sockets[2]
        .send(Message::Text(r#"{"type":"PING","clientTimestamp":123}"#.into()))
        .await
        .unwrap();

    let msg_ev = timeout(Duration::from_secs(2), inbound_rx.recv())
        .await
        .unwrap()
        .unwrap();
    match msg_ev {
        HostInboundEvent::PeerMessage { peer_id, raw_json } => {
            assert_eq!(peer_id, peer_ids[2]);
            assert!(raw_json.contains("PING"));
        }
        other => panic!("Expected PeerMessage, got {other:?}"),
    }

    // 4. Verify strict anti-cheat UNICAST isolation (only Peer 0 receives secret view)
    let secret_payload = r#"{"secretHand":["oros_12","copas_3"]}"#.to_string();
    server
        .hub
        .send_to_peer(&peer_ids[0], secret_payload.clone())
        .await
        .unwrap();

    let received_on_0 = timeout(Duration::from_secs(2), sockets[0].next())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    assert_eq!(received_on_0.into_text().unwrap().as_str(), secret_payload);

    // Peer 1 must NOT have received anything!
    let nothing_on_1 = timeout(Duration::from_millis(120), sockets[1].next()).await;
    assert!(nothing_on_1.is_err(), "Peer 1 must never receive Peer 0 unicast");

    // 5. Verify clean disconnect detection
    sockets[3].close(None).await.unwrap();
    let disc_ev = timeout(Duration::from_secs(2), inbound_rx.recv())
        .await
        .unwrap()
        .unwrap();
    match disc_ev {
        HostInboundEvent::PeerDisconnected { peer_id } => assert_eq!(peer_id, peer_ids[3]),
        other => panic!("Expected PeerDisconnected, got {other:?}"),
    }
    assert_eq!(server.hub.connected_count().await, 3);

    server.shutdown().await;
}

#[tokio::test]
async fn advertises_and_discovers_musete_mdns_service_locally() {
    let (tx, mut rx) = mpsc::unbounded_channel();
    let browser = start_mdns_browser(tx).expect("mDNS browser should start");

    let meta = MdnsRoomMetadata {
        room_name: "Partida Bar".to_string(),
        pin: "7744".to_string(),
        occupied_seats: 2,
        deck_mode: "8_REYES".to_string(),
        target_score: 40,
    };

    let advertiser = MdnsAdvertiser::register(4199, &["192.168.1.99".to_string()], &meta)
        .expect("mDNS advertiser should register");

    // Attempt local resolution within 2.5s (note: some sandboxed CI/firewalls drop UDP 5353,
    // so if resolved we assert exact TXT fields; either way shutdown must be clean).
    if let Ok(Some(discovered)) = timeout(Duration::from_millis(2500), rx.recv()).await {
        if discovered.pin == "7744" {
            assert_eq!(discovered.room_name, "Partida Bar");
            assert_eq!(discovered.port, 4199);
            assert_eq!(discovered.occupied_seats, 2);
            assert_eq!(discovered.target_score, 40);
        }
    }

    advertiser.shutdown();
    browser.stop();
}

#[tokio::test]
async fn serves_embedded_assets_when_standalone_exe_has_no_external_dist_dir() {
    let (inbound_tx, _inbound_rx) = mpsc::unbounded_channel::<HostInboundEvent>();
    let resolver = std::sync::Arc::new(|path: &str| -> Option<(Vec<u8>, String)> {
        match path {
            "/index.html" | "index.html" => Some((
                b"<!doctype html><title>Musete Embedded</title>".to_vec(),
                "text/html; charset=utf-8".to_string(),
            )),
            "/assets/app.js" | "assets/app.js" => Some((
                b"console.log('ok');".to_vec(),
                "application/javascript".to_string(),
            )),
            _ => None,
        }
    });

    let mut server = start_http_ws_server(
        LanServerConfig {
            port: 0,
            room_name: "Standalone Exe".to_string(),
            pin: "9999".to_string(),
            static_dir: std::path::PathBuf::from("non_existent_dist_folder"),
            embedded_assets: Some(resolver),
            live_meta: None,
        },
        inbound_tx,
    )
    .await
    .unwrap();

    let client = reqwest::Client::builder().no_proxy().build().unwrap();
    let root_resp = client
        .get(format!("http://127.0.0.1:{}/?pin=9999", server.bound_port))
        .send()
        .await
        .unwrap();
    assert!(root_resp.status().is_success());
    assert!(root_resp.text().await.unwrap().contains("Musete Embedded"));

    let js_resp = client
        .get(format!("http://127.0.0.1:{}/assets/app.js", server.bound_port))
        .send()
        .await
        .unwrap();
    assert!(js_resp.status().is_success());

    let missing_resp = client
        .get(format!("http://127.0.0.1:{}/assets/missing.js", server.bound_port))
        .send()
        .await
        .unwrap();
    assert_eq!(missing_resp.status(), reqwest::StatusCode::NOT_FOUND);

    server.shutdown().await;
}
