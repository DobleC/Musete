use serde::{Deserialize, Serialize};
use std::{collections::HashMap, sync::Arc};
use tokio::sync::{mpsc, RwLock};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", rename_all_fields = "camelCase", tag = "kind")]
pub enum HostInboundEvent {
    PeerConnected { peer_id: String, remote_addr: String },
    PeerMessage { peer_id: String, raw_json: String },
    PeerDisconnected { peer_id: String },
}

#[derive(Clone, Default)]
pub struct SessionHub {
    peers: Arc<RwLock<HashMap<String, mpsc::UnboundedSender<String>>>>,
}

impl SessionHub {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn register_peer(&self, peer_id: String, tx: mpsc::UnboundedSender<String>) {
        this_insert(&self.peers, peer_id, tx).await;
    }

    pub async fn unregister_peer(&self, peer_id: &str) {
        self.peers.write().await.remove(peer_id);
    }

    /// Sends a serialized JSON payload exclusively to a single peer socket (anti-cheat unicast).
    pub async fn send_to_peer(&self, peer_id: &str, payload: String) -> Result<(), String> {
        let peers = self.peers.read().await;
        let Some(tx) = peers.get(peer_id) else {
            return Err(format!("Peer '{peer_id}' is not connected"));
        };
        tx.send(payload)
            .map_err(|err| format!("Failed to enqueue message for peer '{peer_id}': {err}"))
    }

    /// Broadcasts public non-sensitive messages (e.g. Lobby updates) to all connected peers.
    pub async fn broadcast(&self, payload: &str) -> usize {
        let peers = self.peers.read().await;
        let mut delivered = 0;
        for tx in peers.values() {
            if tx.send(payload.to_string()).is_ok() {
                delivered += 1;
            }
        }
        delivered
    }

    pub async fn connected_count(&self) -> usize {
        self.peers.read().await.len()
    }
}

async fn this_insert(
    peers: &RwLock<HashMap<String, mpsc::UnboundedSender<String>>>,
    peer_id: String,
    tx: mpsc::UnboundedSender<String>,
) {
    peers.write().await.insert(peer_id, tx);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_host_inbound_event_fields_in_camel_case_matching_zod_schema() {
        let connected = serde_json::to_value(HostInboundEvent::PeerConnected {
            peer_id: "p-1".to_string(),
            remote_addr: "192.168.1.20:54321".to_string(),
        })
        .unwrap();
        assert_eq!(connected["kind"], "peerConnected");
        assert_eq!(connected["peerId"], "p-1");
        assert_eq!(connected["remoteAddr"], "192.168.1.20:54321");
        assert!(connected.get("peer_id").is_none());

        let msg = serde_json::to_value(HostInboundEvent::PeerMessage {
            peer_id: "p-2".to_string(),
            raw_json: r#"{"type":"JOIN_ROOM"}"#.to_string(),
        })
        .unwrap();
        assert_eq!(msg["kind"], "peerMessage");
        assert_eq!(msg["peerId"], "p-2");
        assert_eq!(msg["rawJson"], r#"{"type":"JOIN_ROOM"}"#);
        assert!(msg.get("raw_json").is_none());

        let disconnected = serde_json::to_value(HostInboundEvent::PeerDisconnected {
            peer_id: "p-3".to_string(),
        })
        .unwrap();
        assert_eq!(disconnected["kind"], "peerDisconnected");
        assert_eq!(disconnected["peerId"], "p-3");
    }
}
