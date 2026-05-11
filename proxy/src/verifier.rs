

// use crate::{
//     config::{Config, VerifyMode},
//     errors::{PaygateError, Result},
//     invoice::{Invoice, InvoiceStatus, PaymentToken},
// };
// use serde::Deserialize;
// use tracing::{debug, info, warn};

// pub struct PaymentVerifier {
//     config: Config,
//     http: reqwest::Client,
// }

// impl PaymentVerifier {
//     pub fn new(config: Config) -> Self {
//         PaymentVerifier {
//             config,
//             http: reqwest::Client::builder()
//                 .timeout(std::time::Duration::from_secs(10))
//                 .build()
//                 .expect("Failed to build HTTP client"),
//         }
//     }

//     pub async fn verify(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
//         if invoice.status == InvoiceStatus::Paid {
//             return Err(PaygateError::InvalidPaymentToken(
//                 "Invoice already consumed".to_string(),
//             ));
//         }
//         if invoice.is_expired() {
//             return Err(PaygateError::PaymentExpired);
//         }
//         match self.config.verify_mode {
//             VerifyMode::Simulation => self.verify_simulation(token, invoice).await,
//             VerifyMode::OnChain => self.verify_onchain(token, invoice).await,
//         }
//     }

//     async fn verify_simulation(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
//         debug!(tx = %token.tx_signature, "Simulation verify");
//         if token.tx_signature.len() < 32 {
//             return Err(PaygateError::InvalidPaymentToken(
//                 "Signature too short".to_string(),
//             ));
//         }
//         bs58::decode(&token.tx_signature)
//             .into_vec()
//             .map_err(|_| PaygateError::InvalidPaymentToken("Invalid base58".to_string()))?;

//         info!(invoice_id = %invoice.id, tx = %token.tx_signature, "✓ Simulation accepted");
//         Ok(())
//     }

//     async fn verify_onchain(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
//         info!(tx = %token.tx_signature, "Querying Solana RPC...");

//         let rpc_resp: RpcResponse = self
//             .http
//             .post(&self.config.solana_rpc_url)
//             .json(&serde_json::json!({
//                 "jsonrpc": "2.0",
//                 "id": 1,
//                 "method": "getTransaction",
//                 "params": [
//                     token.tx_signature,
//                     {
//                         "encoding": "jsonParsed",
//                         "commitment": "confirmed",
//                         "maxSupportedTransactionVersion": 0
//                     }
//                 ]
//             }))
//             .send()
//             .await
//             .map_err(|e| PaygateError::SolanaRpcError(e.to_string()))?
//             .json()
//             .await
//             .map_err(|e| PaygateError::SolanaRpcError(format!("RPC parse error: {}", e)))?;

//         let tx = rpc_resp.result.ok_or_else(|| {
//             PaygateError::InvalidPaymentToken(
//                 "Transaction not found — wait longer and retry".to_string(),
//             )
//         })?;

//         if tx.meta.err.is_some() {
//             return Err(PaygateError::InvalidPaymentToken(
//                 "Transaction failed on-chain".to_string(),
//             ));
//         }

//         // ── Use token balance deltas — avoids ATA vs wallet confusion ─────────
//         //
//         // postTokenBalances[i].owner  = the wallet that owns the ATA (what we want)
//         // postTokenBalances[i].mint   = token mint
//         // uiTokenAmount.amount        = balance in micro-units AFTER the tx
//         //
//         // We find every account whose balance INCREASED for our mint,
//         // check the owner matches merchant_wallet, and sum the inflow.

//         let received = token_inflow(
//             &tx.meta.pre_token_balances,
//             &tx.meta.post_token_balances,
//             &self.config.usdc_mint,
//             &self.config.merchant_wallet,
//         );

//         debug!(
//             expected = invoice.amount_micro_usdc,
//             received = received,
//             merchant = %self.config.merchant_wallet,
//             mint = %self.config.usdc_mint,
//             "Token balance delta"
//         );

//         if received == 0 {
//             // Dump balances to help diagnose mismatches
//             warn!(
//                 pre  = ?tx.meta.pre_token_balances,
//                 post = ?tx.meta.post_token_balances,
//                 "No matching USDC inflow — check mint and merchant wallet"
//             );
//             return Err(PaygateError::InvalidPaymentToken(
//                 "No USDC transfer found in transaction".to_string(),
//             ));
//         }

//         if received < invoice.amount_micro_usdc {
//             return Err(PaygateError::InsufficientPayment {
//                 expected: invoice.amount_micro_usdc,
//                 actual: received,
//             });
//         }

//         info!(
//             invoice_id = %invoice.id,
//             tx = %token.tx_signature,
//             received_micro_usdc = received,
//             "✓ On-chain payment verified"
//         );
//         Ok(())
//     }
// }

// /// Compute how many micro-units of `mint` flowed INTO `owner_wallet`
// /// by diffing pre/post token balance snapshots.
// ///
// /// Solana RPC returns balances indexed by account position in the tx.
// /// We match on (owner, mint) and sum any positive deltas.
// fn token_inflow(
//     pre: &[TokenBalance],
//     post: &[TokenBalance],
//     mint: &str,
//     owner_wallet: &str,
// ) -> u64 {
//     let mut total: i128 = 0;

//     for post_bal in post {
//         // Must match the token we care about
//         if post_bal.mint != mint {
//             continue;
//         }
//         // Must be owned by our merchant wallet
//         let owner = post_bal.owner.as_deref().unwrap_or("");
//         if owner != owner_wallet {
//             continue;
//         }

//         let post_amount: i128 = post_bal
//             .ui_token_amount
//             .amount
//             .parse()
//             .unwrap_or(0);

//         // Find matching pre-balance by accountIndex
//         let pre_amount: i128 = pre
//             .iter()
//             .find(|p| p.account_index == post_bal.account_index)
//             .and_then(|p| p.ui_token_amount.amount.parse().ok())
//             .unwrap_or(0); // account didn't exist before tx = balance was 0

//         let delta = post_amount - pre_amount;
//         if delta > 0 {
//             total += delta;
//         }
//     }

//     total.max(0) as u64
// }

// // ── Solana RPC types ──────────────────────────────────────────────────────────

// #[derive(Debug, Deserialize)]
// struct RpcResponse {
//     result: Option<TxResult>,
// }

// #[derive(Debug, Deserialize)]
// struct TxResult {
//     meta: TxMeta,
// }

// #[derive(Debug, Deserialize)]
// #[serde(rename_all = "camelCase")]
// struct TxMeta {
//     err: Option<serde_json::Value>,
//     #[serde(default)]
//     pre_token_balances: Vec<TokenBalance>,
//     #[serde(default)]
//     post_token_balances: Vec<TokenBalance>,
// }

// #[derive(Debug, Deserialize)]
// #[serde(rename_all = "camelCase")]
// struct TokenBalance {
//     account_index: u32,
//     mint: String,
//     /// Present in jsonParsed responses — the wallet that owns this ATA
//     owner: Option<String>,
//     ui_token_amount: UiTokenAmount,
// }

// #[derive(Debug, Deserialize)]
// struct UiTokenAmount {
//     /// Raw micro-unit string, e.g. "2000" for 0.002 USDC — no float precision loss
//     amount: String,
// }

use crate::{
    config::{Config, VerifyMode},
    errors::{PaygateError, Result},
    invoice::{Invoice, InvoiceStatus, PaymentToken},
};
use serde::Deserialize;
use tracing::{debug, info, warn};

pub struct PaymentVerifier {
    config: Config,
    http: reqwest::Client,
}

impl PaymentVerifier {
    pub fn new(config: Config) -> Self {
        PaymentVerifier {
            config,
            http: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(10))
                .build()
                .expect("Failed to build HTTP client"),
        }
    }

    pub async fn verify(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        if invoice.status == InvoiceStatus::Paid {
            return Err(PaygateError::InvalidPaymentToken(
                "Invoice already consumed".to_string(),
            ));
        }
        if invoice.is_expired() {
            return Err(PaygateError::PaymentExpired);
        }

        match self.config.verify_mode {
            VerifyMode::Simulation => self.verify_simulation(token, invoice).await,
            VerifyMode::OnChain => self.verify_onchain(token, invoice).await,
        }
    }

    // ── Simulation mode ───────────────────────────────────────────────────────

    async fn verify_simulation(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        debug!(tx = %token.tx_signature, "Simulation verify");

        if token.tx_signature.len() < 32 {
            return Err(PaygateError::InvalidPaymentToken(
                "Signature too short".to_string(),
            ));
        }
        bs58::decode(&token.tx_signature)
            .into_vec()
            .map_err(|_| PaygateError::InvalidPaymentToken("Invalid base58".to_string()))?;

        info!(invoice_id = %invoice.id, tx = %token.tx_signature, "✓ Simulation accepted");

        // Fire Dodo even in simulation — lets you test the integration without real txs
        self.notify_dodo(token, invoice).await;

        Ok(())
    }

    // ── On-chain mode ─────────────────────────────────────────────────────────

    async fn verify_onchain(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        info!(tx = %token.tx_signature, "Querying Solana RPC...");

        let rpc_resp: RpcResponse = self
            .http
            .post(&self.config.solana_rpc_url)
            .json(&serde_json::json!({
                "jsonrpc": "2.0",
                "id": 1,
                "method": "getTransaction",
                "params": [
                    token.tx_signature,
                    {
                        "encoding": "jsonParsed",
                        "commitment": "confirmed",
                        "maxSupportedTransactionVersion": 0
                    }
                ]
            }))
            .send()
            .await
            .map_err(|e| PaygateError::SolanaRpcError(e.to_string()))?
            .json()
            .await
            .map_err(|e| PaygateError::SolanaRpcError(format!("RPC parse error: {}", e)))?;

        let tx = rpc_resp.result.ok_or_else(|| {
            PaygateError::InvalidPaymentToken(
                "Transaction not found — may still be propagating, retry in 5s".to_string(),
            )
        })?;

        if tx.meta.err.is_some() {
            return Err(PaygateError::InvalidPaymentToken(
                "Transaction failed on-chain".to_string(),
            ));
        }

        let received = token_inflow(
            &tx.meta.pre_token_balances,
            &tx.meta.post_token_balances,
            &self.config.usdc_mint,
            &self.config.merchant_wallet,
        );

        debug!(
            expected = invoice.amount_micro_usdc,
            received,
            merchant = %self.config.merchant_wallet,
            mint = %self.config.usdc_mint,
            "Token balance delta"
        );

        if received == 0 {
            warn!(
                pre  = ?tx.meta.pre_token_balances,
                post = ?tx.meta.post_token_balances,
                "No matching USDC inflow — check mint and merchant wallet in .env"
            );
            return Err(PaygateError::InvalidPaymentToken(
                "No USDC transfer found in transaction".to_string(),
            ));
        }

        if received < invoice.amount_micro_usdc {
            return Err(PaygateError::InsufficientPayment {
                expected: invoice.amount_micro_usdc,
                actual: received,
            });
        }

        info!(
            invoice_id = %invoice.id,
            tx = %token.tx_signature,
            received_micro_usdc = received,
            "✓ On-chain payment verified"
        );

        // Fire Dodo async — does not block the agent's response
        self.notify_dodo(token, invoice).await;

        Ok(())
    }

    // ── Dodo Payments integration ─────────────────────────────────────────────
    //
    // Creates a Checkout Session in Dodo to record the USDC settlement
    // as a fiat payment event. The merchant sees it in their Dodo dashboard
    // and receives a fiat payout in their local currency (INR, USD, etc.).
    //
    // Correct endpoint: POST https://test.dodopayments.com/checkout/sessions
    //                                                       ^^^^^^^^^^^^^^^^
    // The old code used "/v1/settlements" which does NOT exist in Dodo's API.
    //
    // Required .env vars:
    //   DODO_API_KEY        — from app.dodopayments.com → Developer → API Keys (test key)
    //   DODO_PRODUCT_ID     — create a one-time product in Dodo dashboard, copy its ID
    //   DODO_BILLING_COUNTRY — ISO 3166-1 alpha-2, e.g. "IN" for India (optional, defaults IN)

    async fn notify_dodo(&self, token: &PaymentToken, invoice: &Invoice) {
        let api_key = match &self.config.dodo_api_key {
            Some(k) => k.clone(),
            None => {
                warn!("DODO_API_KEY not set in .env — skipping Dodo notification");
                return;
            }
        };

        let product_id = std::env::var("DODO_PRODUCT_ID")
            .unwrap_or_else(|_| "pdt_paygate_api_access".to_string());

        let billing_country = std::env::var("DODO_BILLING_COUNTRY")
            .unwrap_or_else(|_| "IN".to_string());

        // Customer email — derive from invoice ID so each payment is uniquely identifiable
        let customer_email = format!("agent+{}@paygate.ai", &invoice.id[..8]);

        let payload = serde_json::json!({
            "product_cart": [{
                "product_id": product_id,
                "quantity": 1
            }],
            "customer": {
                "email": customer_email,
                "name": "Autonomous AI Agent"
            },
            "billing_address": {
                "country": billing_country
            },
            "return_url": "https://paygate.ai/payment-complete",
            "metadata": {
                "invoice_id": invoice.id,
                "solana_tx": token.tx_signature,
                "amount_micro_usdc": invoice.amount_micro_usdc.to_string(),
                "amount_display": invoice.amount_display,
                "resource_path": invoice.resource_path,
                "network": "solana-devnet",
                "settled_via": "x402-paygate"
            }
        });

        let http = self.http.clone();
        let invoice_id = invoice.id.clone();
        let tx_short = if token.tx_signature.len() >= 12 {
            token.tx_signature[..12].to_string()
        } else {
            token.tx_signature.clone()
        };

        tokio::spawn(async move {
            let res = http
                .post("https://test.dodopayments.com/checkout/sessions")
                .header("Authorization", format!("Bearer {}", api_key))
                .header("Content-Type", "application/json")
                .json(&payload)
                .send()
                .await;

            match res {
                Ok(resp) => {
                    let status = resp.status();
                    let body = resp
                        .text()
                        .await
                        .unwrap_or_else(|_| "<unreadable body>".to_string());

                    if status.is_success() {
                        let checkout_url = serde_json::from_str::<serde_json::Value>(&body)
                            .ok()
                            .and_then(|v| v.get("checkout_url")?.as_str().map(String::from))
                            .unwrap_or_else(|| "(no url in response)".to_string());

                        info!(
                            invoice_id = %invoice_id,
                            tx = %tx_short,
                            %checkout_url,
                            "✅ Dodo: checkout session created — merchant receives fiat payout"
                        );
                    } else {
                        // Full body logged so you can see exactly what failed
                        warn!(
                            invoice_id = %invoice_id,
                            %status,
                            %body,
                            "⚠️ Dodo rejected session — verify DODO_PRODUCT_ID exists and API key is test mode"
                        );
                    }
                }
                Err(e) => {
                    warn!(
                        invoice_id = %invoice_id,
                        error = %e,
                        "❌ Dodo connection error"
                    );
                }
            }
        });
    }
}

// ── Token balance delta ───────────────────────────────────────────────────────

fn token_inflow(
    pre: &[TokenBalance],
    post: &[TokenBalance],
    mint: &str,
    owner_wallet: &str,
) -> u64 {
    let mut total: i128 = 0;

    for post_bal in post {
        if post_bal.mint != mint {
            continue;
        }
        let owner = post_bal.owner.as_deref().unwrap_or("");
        if owner != owner_wallet {
            continue;
        }
        let post_amount: i128 = post_bal.ui_token_amount.amount.parse().unwrap_or(0);
        let pre_amount: i128 = pre
            .iter()
            .find(|p| p.account_index == post_bal.account_index)
            .and_then(|p| p.ui_token_amount.amount.parse().ok())
            .unwrap_or(0);

        let delta = post_amount - pre_amount;
        if delta > 0 {
            total += delta;
        }
    }

    total.max(0) as u64
}

// ── Solana RPC types ──────────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct RpcResponse {
    result: Option<TxResult>,
}

#[derive(Debug, Deserialize)]
struct TxResult {
    meta: TxMeta,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TxMeta {
    err: Option<serde_json::Value>,
    #[serde(default)]
    pre_token_balances: Vec<TokenBalance>,
    #[serde(default)]
    post_token_balances: Vec<TokenBalance>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TokenBalance {
    account_index: u32,
    mint: String,
    owner: Option<String>,
    ui_token_amount: UiTokenAmount,
}

#[derive(Debug, Deserialize)]
struct UiTokenAmount {
    amount: String,
}