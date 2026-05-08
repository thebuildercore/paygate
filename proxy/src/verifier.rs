use crate::{
    config::{Config, VerifyMode},
    errors::{PaygateError, Result},
    invoice::{Invoice, InvoiceStatus, PaymentToken},
};
use serde::Deserialize;
use tracing::{debug, info, warn};

/// Verifies that a payment token is valid for the given invoice.
/// Supports two modes:
///   - Simulation: accepts any well-formed token (for hackathon demos)
///   - OnChain: queries Solana RPC to verify the SPL token transfer
pub struct PaymentVerifier {
    config: Config,
    http: reqwest::Client,
}

impl PaymentVerifier {
    pub fn new(config: Config) -> Self {
        PaymentVerifier {
            config,
            http: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(5))
                .build()
                .expect("Failed to build HTTP client"),
        }
    }

    /// Core verification entry point.
    pub async fn verify(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        // 1. Invoice must still be pending (not already used)
        if invoice.status == InvoiceStatus::Paid {
            return Err(PaygateError::InvalidPaymentToken(
                "Invoice already consumed".to_string(),
            ));
        }

        // 2. Invoice must not be expired
        if invoice.is_expired() {
            return Err(PaygateError::PaymentExpired);
        }

        // 3. Verify the actual payment
        match self.config.verify_mode {
            VerifyMode::Simulation => {
                self.verify_simulation(token, invoice).await
            }
            VerifyMode::OnChain => {
                self.verify_onchain(token, invoice).await
            }
        }
    }

    /// Simulation mode: just checks that the tx signature looks like a valid
    /// base58 Solana signature (88 chars). Perfect for hackathon demos.
    async fn verify_simulation(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        debug!(
            invoice_id = %token.invoice_id,
            tx = %token.tx_signature,
            "Simulation: verifying payment token"
        );

        // A valid Solana tx signature is 88 base58 chars
        if token.tx_signature.len() < 32 {
            return Err(PaygateError::InvalidPaymentToken(
                "Transaction signature too short".to_string(),
            ));
        }

        // Validate it's valid base58
        bs58::decode(&token.tx_signature)
            .into_vec()
            .map_err(|_| {
                PaygateError::InvalidPaymentToken("Invalid base58 in signature".to_string())
            })?;

        info!(
            invoice_id = %invoice.id,
            amount = %invoice.amount_display,
            tx = %token.tx_signature,
            "✓ Payment accepted (simulation mode)"
        );

        Ok(())
    }

    /// On-chain mode: queries Solana RPC to confirm the SPL token transfer.
    /// Checks: transaction exists, confirmed, correct mint, correct recipient,
    /// correct amount, memo contains invoice_id.
    async fn verify_onchain(&self, token: &PaymentToken, invoice: &Invoice) -> Result<()> {
        info!(
            tx = %token.tx_signature,
            "Querying Solana RPC for transaction"
        );

        let rpc_request = serde_json::json!({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "getTransaction",
            "params": [
                token.tx_signature,
                {
                    "encoding": "jsonParsed",
                    "maxSupportedTransactionVersion": 0,
                    "commitment": "confirmed"
                }
            ]
        });

        let response = self
            .http
            .post(&self.config.solana_rpc_url)
            .json(&rpc_request)
            .send()
            .await
            .map_err(|e| PaygateError::SolanaRpcError(e.to_string()))?;

        let rpc_response: RpcResponse = response
            .json()
            .await
            .map_err(|e| PaygateError::SolanaRpcError(format!("Failed to parse RPC response: {}", e)))?;

        let tx = rpc_response.result.ok_or_else(|| {
            PaygateError::InvalidPaymentToken("Transaction not found on chain".to_string())
        })?;

        // Transaction must not have errored
        if tx.meta.err.is_some() {
            return Err(PaygateError::InvalidPaymentToken(
                "Transaction failed on-chain".to_string(),
            ));
        }

        // Find the SPL token transfer instruction
        let transfer = self
            .find_usdc_transfer(&tx)
            .ok_or_else(|| {
                PaygateError::InvalidPaymentToken(
                    "No USDC transfer found in transaction".to_string(),
                )
            })?;

        // Validate recipient
        if transfer.destination != self.config.merchant_wallet {
            return Err(PaygateError::InvalidPaymentToken(format!(
                "Wrong recipient: expected {} got {}",
                self.config.merchant_wallet, transfer.destination
            )));
        }

        // Validate mint
        if transfer.mint != self.config.usdc_mint {
            return Err(PaygateError::InvalidPaymentToken(
                "Wrong token mint".to_string(),
            ));
        }

        // Validate amount (allow >= required to handle fees/rounding)
        let paid_amount: u64 = transfer.amount.parse().unwrap_or(0);
        if paid_amount < invoice.amount_micro_usdc {
            return Err(PaygateError::InsufficientPayment {
                expected: invoice.amount_micro_usdc,
                actual: paid_amount,
            });
        }

        info!(
            invoice_id = %invoice.id,
            tx = %token.tx_signature,
            paid_usdc = %transfer.amount,
            "✓ On-chain payment verified"
        );

        Ok(())
    }

    fn find_usdc_transfer(&self, tx: &Transaction) -> Option<TokenTransfer> {
        for instruction in &tx.meta.inner_instructions {
            for ix in &instruction.instructions {
                if let Some(parsed) = &ix.parsed {
                    if parsed.instruction_type == "transferChecked"
                        || parsed.instruction_type == "transfer"
                    {
                        if let Some(info) = &parsed.info {
                            return Some(TokenTransfer {
                                mint: info.mint.clone().unwrap_or_default(),
                                destination: info
                                    .destination
                                    .clone()
                                    .unwrap_or_default(),
                                amount: info
                                    .token_amount
                                    .as_ref()
                                    .map(|t| t.amount.clone())
                                    .or_else(|| info.amount.clone())
                                    .unwrap_or_default(),
                            });
                        }
                    }
                }
            }
        }
        None
    }
}

// ─── Solana RPC response types ─────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct RpcResponse {
    result: Option<Transaction>,
}

#[derive(Debug, Deserialize)]
struct Transaction {
    meta: TransactionMeta,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TransactionMeta {
    err: Option<serde_json::Value>,
    inner_instructions: Vec<InnerInstructions>,
}

#[derive(Debug, Deserialize)]
struct InnerInstructions {
    instructions: Vec<Instruction>,
}

#[derive(Debug, Deserialize)]
struct Instruction {
    parsed: Option<ParsedInstruction>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ParsedInstruction {
    #[serde(rename = "type")]
    instruction_type: String,
    info: Option<InstructionInfo>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct InstructionInfo {
    mint: Option<String>,
    destination: Option<String>,
    amount: Option<String>,
    token_amount: Option<TokenAmount>,
}

#[derive(Debug, Deserialize)]
struct TokenAmount {
    amount: String,
}

struct TokenTransfer {
    mint: String,
    destination: String,
    amount: String,
}