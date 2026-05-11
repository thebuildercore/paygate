

// use chrono::{DateTime, Utc};
// use dashmap::DashMap;
// use serde::{Deserialize, Serialize};
// use std::{sync::Arc, time::Duration};
// use uuid::Uuid;

// /// A payment invoice issued to an AI agent.
// /// Compatible with the x402 HTTP Payment Required standard.
// #[derive(Debug, Clone, Serialize, Deserialize)]
// pub struct Invoice {
//     /// Unique invoice identifier (also used as payment reference)
//     pub id: String,

//     /// Solana devnet/mainnet wallet to receive USDC
//     pub recipient_wallet: String,

//     /// USDC SPL token mint address
//     pub usdc_mint: String,

//     /// Amount in USDC micro-units (1 USDC = 1_000_000)
//     pub amount_micro_usdc: u64,

//     /// Human-readable amount (e.g. "0.001000")
//     pub amount_display: String,

//     /// What this payment is for
//     pub description: String,

//     /// The original API path the agent was trying to access
//     pub resource_path: String,

//     /// When this invoice was issued (ISO 8601)
//     pub issued_at: DateTime<Utc>,

//     /// When this invoice expires
//     pub expires_at: DateTime<Utc>,

//     /// Current state
//     pub status: InvoiceStatus,

//     /// Solana transaction signature once paid
//     pub payment_signature: Option<String>,
// }

// #[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
// #[serde(rename_all = "lowercase")]
// pub enum InvoiceStatus {
//     Pending,
//     Paid,
//     Expired,
// }

// impl Invoice {
//     pub fn new(
//         recipient_wallet: String,
//         usdc_mint: String,
//         amount_micro_usdc: u64,
//         description: String,
//         resource_path: String,
//         ttl: Duration,
//     ) -> Self {
//         let now = Utc::now();
//         let expires_at = now + chrono::Duration::from_std(ttl).unwrap();
//         let amount_display = format!("{:.6}", amount_micro_usdc as f64 / 1_000_000.0);

//         Invoice {
//             id: Uuid::new_v4().to_string(),
//             recipient_wallet,
//             usdc_mint,
//             amount_micro_usdc,
//             amount_display,
//             description,
//             resource_path,
//             issued_at: now,
//             expires_at,
//             status: InvoiceStatus::Pending,
//             payment_signature: None,
//         }
//     }

//     pub fn is_expired(&self) -> bool {
//         Utc::now() > self.expires_at
//     }

//     /// Builds the x402-compliant payment instructions object.
//     /// This is embedded in the X-Payment-Instructions header.
//     pub fn to_x402_payload(&self) -> X402PaymentPayload {
//         X402PaymentPayload {
//             version: "1".to_string(),
//             scheme: "exact".to_string(),
//             network: "solana".to_string(),
//             invoice_id: self.id.clone(),
//             recipient: self.recipient_wallet.clone(),
//             token_mint: self.usdc_mint.clone(),
//             amount: self.amount_micro_usdc.to_string(),
//             amount_display: format!("{} USDC", self.amount_display),
//             memo: self.id.clone(), // Agent MUST include invoice ID as memo
//             expires_at: self.expires_at.to_rfc3339(),
//             description: self.description.clone(),
//             resource: self.resource_path.clone(),
//         }
//     }
// }

// /// x402 standard payment instructions payload (JSON-serialized into header)
// #[derive(Debug, Serialize, Deserialize)]
// pub struct X402PaymentPayload {
//     pub version: String,
//     pub scheme: String,
//     pub network: String,
//     pub invoice_id: String,
//     pub recipient: String,
//     pub token_mint: String,
//     pub amount: String,
//     pub amount_display: String,
//     pub memo: String,
//     pub expires_at: String,
//     pub description: String,
//     pub resource: String,
// }

// /// Parsed payment token submitted by an agent in X-Payment-Token header.
// /// Format: <invoice_id>:<solana_tx_signature>
// #[derive(Debug, Clone)]
// pub struct PaymentToken {
//     pub invoice_id: String,
//     pub tx_signature: String,
// }

// impl PaymentToken {
//     pub fn parse(raw: &str) -> Option<Self> {
//         let parts: Vec<&str> = raw.splitn(2, ':').collect();
//         if parts.len() != 2 {
//             return None;
//         }
//         Some(PaymentToken {
//             invoice_id: parts[0].to_string(),
//             tx_signature: parts[1].to_string(),
//         })
//     }

//     pub fn encode(invoice_id: &str, tx_signature: &str) -> String {
//         format!("{}:{}", invoice_id, tx_signature)
//     }
// }

// /// Thread-safe in-memory invoice store backed by DashMap.
// /// In production this would be Redis or Postgres.
// #[derive(Clone)]
// pub struct InvoiceStore {
//     inner: Arc<DashMap<String, Invoice>>,
// }

// impl InvoiceStore {
//     pub fn new() -> Self {
//         InvoiceStore {
//             inner: Arc::new(DashMap::new()),
//         }
//     }

//     pub fn insert(&self, invoice: Invoice) -> String {
//         let id = invoice.id.clone();
//         self.inner.insert(id.clone(), invoice);
//         id
//     }

//     pub fn get(&self, id: &str) -> Option<Invoice> {
//         self.inner.get(id).map(|r| r.clone())
//     }

//     pub fn mark_paid(&self, id: &str, tx_signature: String) -> bool {
//         if let Some(mut invoice) = self.inner.get_mut(id) {
//             invoice.status = InvoiceStatus::Paid;
//             invoice.payment_signature = Some(tx_signature);
//             true
//         } else {
//             false
//         }
//     }

//     pub fn count(&self) -> usize {
//         self.inner.len()
//     }

//     /// Background task: remove expired pending invoices to prevent memory leak.
//     pub fn purge_expired(&self) {
//         self.inner.retain(|_, v| {
//             !(v.status == InvoiceStatus::Pending && v.is_expired())
//         });
//     }
// }


use chrono::{DateTime, Utc};
use dashmap::DashMap;
use serde::{Deserialize, Serialize};
use std::{sync::Arc, time::Duration};
use uuid::Uuid;

/// A payment invoice issued to an AI agent.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Invoice {
    /// Unique identifier — also used as Solana memo and token prefix.
    pub id: String,
    /// Solana wallet that receives USDC.
    pub recipient_wallet: String,
    /// USDC SPL token mint address.
    pub usdc_mint: String,
    /// Amount in USDC micro-units (1 USDC = 1_000_000).
    pub amount_micro_usdc: u64,
    /// Human-readable amount, e.g. "0.001000 USDC".
    pub amount_display: String,
    /// What the agent is paying for.
    pub description: String,
    /// The API path the agent was trying to reach.
    pub resource_path: String,
    pub issued_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
    pub status: InvoiceStatus,
    /// Filled in once the payment is confirmed.
    pub payment_signature: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum InvoiceStatus {
    Pending,
    Paid,
    Expired,
}

impl Invoice {
    pub fn new(
        recipient_wallet: String,
        usdc_mint: String,
        amount_micro_usdc: u64,
        description: String,
        resource_path: String,
        ttl: Duration,
    ) -> Self {
        let now = Utc::now();
        let expires_at = now + chrono::Duration::from_std(ttl).unwrap_or(chrono::Duration::minutes(5));
        Invoice {
            id: Uuid::new_v4().to_string(),
            recipient_wallet,
            usdc_mint,
            amount_micro_usdc,
            amount_display: format!("{:.6} USDC", amount_micro_usdc as f64 / 1_000_000.0),
            description,
            resource_path,
            issued_at: now,
            expires_at,
            status: InvoiceStatus::Pending,
            payment_signature: None,
        }
    }

    pub fn is_expired(&self) -> bool {
        Utc::now() > self.expires_at
    }

    /// Builds the JSON payload embedded in X-Payment-Instructions header.
    pub fn to_x402_payload(&self) -> X402PaymentPayload {
        X402PaymentPayload {
            version: "1".to_string(),
            scheme: "exact".to_string(),
            network: "solana-devnet".to_string(),
            invoice_id: self.id.clone(),
            recipient: self.recipient_wallet.clone(),
            token_mint: self.usdc_mint.clone(),
            amount: self.amount_micro_usdc.to_string(),
            amount_display: self.amount_display.clone(),
            // Agent MUST include invoice_id as memo so verifier can match it
            memo: self.id.clone(),
            expires_at: self.expires_at.to_rfc3339(),
            description: self.description.clone(),
            resource: self.resource_path.clone(),
        }
    }
}

/// JSON payload the agent reads from the 402 body or X-Payment-Instructions header.
#[derive(Debug, Serialize, Deserialize)]
pub struct X402PaymentPayload {
    pub version: String,
    pub scheme: String,
    pub network: String,
    pub invoice_id: String,
    pub recipient: String,
    pub token_mint: String,
    /// Amount in micro-USDC (string to avoid JS precision loss with large u64)
    pub amount: String,
    pub amount_display: String,
    /// Solana transaction memo the agent must include
    pub memo: String,
    pub expires_at: String,
    pub description: String,
    pub resource: String,
}

/// Parsed X-Payment-Token header value.
/// Wire format:  <invoice_id>:<solana_tx_signature>
#[derive(Debug, Clone)]
pub struct PaymentToken {
    pub invoice_id: String,
    pub tx_signature: String,
}

impl PaymentToken {
    pub fn parse(raw: &str) -> Option<Self> {
        // splitn(2) so a base58 signature containing ':' doesn't break anything
        let mut parts = raw.splitn(2, ':');
        let invoice_id = parts.next()?.trim().to_string();
        let tx_signature = parts.next()?.trim().to_string();
        if invoice_id.is_empty() || tx_signature.is_empty() {
            return None;
        }
        Some(PaymentToken { invoice_id, tx_signature })
    }

    pub fn encode(invoice_id: &str, tx_signature: &str) -> String {
        format!("{}:{}", invoice_id, tx_signature)
    }
}

/// Thread-safe in-memory invoice store backed by DashMap.
/// Arc<DashMap> gives us lock-free concurrent access across Tokio tasks.
#[derive(Clone)]
pub struct InvoiceStore {
    inner: Arc<DashMap<String, Invoice>>,
}

impl InvoiceStore {
    pub fn new() -> Self {
        InvoiceStore {
            inner: Arc::new(DashMap::new()),
        }
    }

    /// Insert invoice and return its ID.
    pub fn insert(&self, invoice: Invoice) -> String {
        let id = invoice.id.clone();
        self.inner.insert(id.clone(), invoice);
        id
    }

    /// Fetch a clone of the invoice (DashMap ref must not be held across await).
    pub fn get(&self, id: &str) -> Option<Invoice> {
        self.inner.get(id).map(|r| r.clone())
    }

    /// Transition to Paid and record the transaction signature.
    /// Returns false if the invoice ID doesn't exist.
    pub fn mark_paid(&self, id: &str, tx_signature: String) -> bool {
        if let Some(mut invoice) = self.inner.get_mut(id) {
            invoice.status = InvoiceStatus::Paid;
            invoice.payment_signature = Some(tx_signature);
            true
        } else {
            false
        }
    }

    /// Alias used by the x402 flow — same as mark_paid but without a signature.
    /// Kept for API compatibility if you call it with just an ID.
    pub fn mark_used(&self, id: &str) -> bool {
        if let Some(mut invoice) = self.inner.get_mut(id) {
            invoice.status = InvoiceStatus::Paid;
            true
        } else {
            false
        }
    }

    pub fn count(&self) -> usize {
        self.inner.len()
    }

    /// Call this periodically (e.g. every 60s) to free memory.
    /// Only removes Pending invoices past their expiry — Paid records are kept.
    pub fn purge_expired(&self) {
        self.inner
            .retain(|_, v| !(v.status == InvoiceStatus::Pending && v.is_expired()));
    }
}

impl Default for InvoiceStore {
    fn default() -> Self {
        Self::new()
    }
}