use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum PaygateError {
    #[error("Payment required")]
    PaymentRequired,

    #[error("Invalid payment token: {0}")]
    InvalidPaymentToken(String),

    #[error("Payment expired")]
    PaymentExpired,

    #[error("Payment amount insufficient: expected {expected} got {actual}")]
    InsufficientPayment { expected: u64, actual: u64 },

    #[error("Invoice not found: {0}")]
    InvoiceNotFound(String),

    #[error("Upstream error: {0}")]
    UpstreamError(String),

    #[error("Configuration error: {0}")]
    ConfigError(String),

    #[error("Solana RPC error: {0}")]
    SolanaRpcError(String),

    #[error("Internal error: {0}")]
    Internal(#[from] anyhow::Error),
}

impl IntoResponse for PaygateError {
    fn into_response(self) -> Response {
        let (status, code, message) = match &self {
            PaygateError::PaymentRequired => (
                StatusCode::PAYMENT_REQUIRED,
                "payment_required",
                self.to_string(),
            ),
            PaygateError::InvalidPaymentToken(msg) => (
                StatusCode::UNAUTHORIZED,
                "invalid_payment_token",
                msg.clone(),
            ),
            PaygateError::PaymentExpired => (
                StatusCode::PAYMENT_REQUIRED,
                "payment_expired",
                self.to_string(),
            ),
            PaygateError::InsufficientPayment { .. } => (
                StatusCode::PAYMENT_REQUIRED,
                "insufficient_payment",
                self.to_string(),
            ),
            PaygateError::InvoiceNotFound(id) => (
                StatusCode::NOT_FOUND,
                "invoice_not_found",
                format!("Invoice {} not found", id),
            ),
            PaygateError::UpstreamError(msg) => (
                StatusCode::BAD_GATEWAY,
                "upstream_error",
                msg.clone(),
            ),
            _ => (
                StatusCode::INTERNAL_SERVER_ERROR,
                "internal_error",
                "Internal server error".to_string(),
            ),
        };

        let body = Json(json!({
            "error": code,
            "message": message,
            "paygate_version": "0.1.0"
        }));

        (status, body).into_response()
    }
}

pub type Result<T> = std::result::Result<T, PaygateError>;