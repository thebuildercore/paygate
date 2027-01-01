use axum::{
    body::Body,
    extract::{Request, State},
    http::{HeaderMap, HeaderName, HeaderValue, StatusCode},
    response::Response,
};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use std::str::FromStr;
use tracing::{debug, info, warn};

use crate::{
    errors::{PaygateError, Result},
    invoice::{Invoice, InvoiceStore, PaymentToken},
    state::AppState,
};

// ── Header constants (our custom x402-style protocol) ─────────────────────────
pub const HEADER_PAYMENT_REQUIRED: &str = "x-payment-required";
pub const HEADER_PAYMENT_INSTRUCTIONS: &str = "x-payment-instructions";
pub const HEADER_PAYMENT_TOKEN: &str = "x-payment-token";
pub const HEADER_PAYMENT_RECEIPT: &str = "x-payment-receipt";
pub const HEADER_PAYGATE_VERSION: &str = "x-paygate-version";

/// Main proxy handler — every request routes through here.
///
/// Flow:
///   A. X-Payment-Token present  → verify payment → proxy upstream → return with receipt
///   B. No token                 → create invoice → return HTTP 402 with instructions
pub async fn proxy_handler(
    State(state): State<AppState>,
    req: Request,
) -> std::result::Result<Response, PaygateError> {
    let path = req.uri().path().to_string();
    let method = req.method().clone();

    debug!(path = %path, method = %method, "Incoming request");

    // Grab the payment token header before we consume req
    let payment_token_raw = req
        .headers()
        .get(HEADER_PAYMENT_TOKEN)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    match payment_token_raw {
        Some(raw_token) => handle_paid_request(state, req, raw_token, &path).await,
        None => {
            let route = state.config.route_for_path(&path).clone();
            handle_unpaid_request(state, &path, &route).await
        }
    }
}

// ── Path A: No payment — issue 402 ────────────────────────────────────────────

async fn handle_unpaid_request(
    state: AppState,
    path: &str,
    route: &crate::config::RouteConfig,
) -> std::result::Result<Response, PaygateError> {
    let invoice = Invoice::new(
        state.config.merchant_wallet.clone(),
        state.config.usdc_mint.clone(),
        route.price_lamports,
        route.description.clone(),
        path.to_string(),
        state.config.invoice_ttl(),
    );

    let invoice_id = invoice.id.clone();
    let x402_payload = invoice.to_x402_payload();

    // Persist invoice so the second request can find it
    state.store.insert(invoice);

    let instructions_json = serde_json::to_string(&x402_payload)
        .map_err(|e| PaygateError::Internal(anyhow::anyhow!(e.to_string())))?;
    let instructions_b64 = BASE64.encode(&instructions_json);

    info!(
        invoice_id = %invoice_id,
        path = %path,
        amount = %x402_payload.amount_display,
        "Issued invoice → 402"
    );

    let body = serde_json::json!({
        "error": "payment_required",
        "message": format!(
            "This endpoint costs {}. Pay on Solana and retry with X-Payment-Token.",
            x402_payload.amount_display
        ),
        "invoice_id": invoice_id,
        "payment_instructions": x402_payload,
        "how_to_pay": {
            "step_1": "Send exact USDC to the recipient wallet on Solana devnet",
            "step_2": "Include the invoice_id as the transaction memo",
            "step_3": format!("Retry with header → X-Payment-Token: {}:<tx_signature>", invoice_id)
        }
    });

    Ok(Response::builder()
        .status(StatusCode::PAYMENT_REQUIRED)
        .header("content-type", "application/json")
        .header(HEADER_PAYMENT_REQUIRED, "true")
        .header(HEADER_PAYMENT_INSTRUCTIONS, &instructions_b64)
        .header(HEADER_PAYGATE_VERSION, "0.1.0")
        .body(Body::from(serde_json::to_string(&body).unwrap()))
        .expect("402 response construction cannot fail"))
}

// ── Path B: Payment token present — verify then proxy ─────────────────────────

async fn handle_paid_request(
    state: AppState,
    req: Request,
    raw_token: String,
    path: &str,
) -> std::result::Result<Response, PaygateError> {
    // 1. Parse "invoice_id:tx_signature"
    let token = PaymentToken::parse(&raw_token).ok_or_else(|| {
        PaygateError::InvalidPaymentToken(
            "Malformed token — expected <invoice_id>:<tx_signature>".to_string(),
        )
    })?;

    // 2. Look up the invoice
    let invoice = state
        .store
        .get(&token.invoice_id)
        .ok_or_else(|| PaygateError::InvoiceNotFound(token.invoice_id.clone()))?;

    // 3. Guard: already paid? (replay attack prevention)
    if invoice.status == crate::invoice::InvoiceStatus::Paid {
        return Err(PaygateError::InvalidPaymentToken(
            "Invoice already consumed — request a new one".to_string(),
        ));
    }

    // 4. Guard: expired?
    if invoice.is_expired() {
        return Err(PaygateError::InvoiceNotFound(
            format!("Invoice {} has expired", token.invoice_id),
        ));
    }

    // 5. Verify on-chain (or simulation)
    state.verifier.verify(&token, &invoice).await?;

    // 6. Mark consumed before forwarding (prevents TOCTOU replay)
    state.store.mark_paid(&token.invoice_id, token.tx_signature.clone());

    info!(
        invoice_id = %token.invoice_id,
        tx = %token.tx_signature,
        path = %path,
        "Payment verified → proxying upstream"
    );

    // 7. Proxy the request upstream
    let upstream_resp = forward_upstream(&state, req, path).await?;

    // 8. Attach receipt header
    let receipt = serde_json::json!({
        "invoice_id": token.invoice_id,
        "tx_signature": token.tx_signature,
        "status": "paid",
        "amount": invoice.amount_display,
    });
    let receipt_str = serde_json::to_string(&receipt).unwrap();
    inject_receipt_header(upstream_resp, &receipt_str)
}

// ── Upstream forwarding ────────────────────────────────────────────────────────

async fn forward_upstream(
    state: &AppState,
    req: Request,
    path: &str,
) -> Result<Response> {
    let route = state.config.route_for_path(path);
    let base = route
        .upstream_override
        .as_deref()
        .unwrap_or(&state.config.upstream_base_url);

    // Preserve the full URI (path + query string)
    let upstream_url = format!("{}{}", base, req.uri());

    let method = reqwest::Method::from_bytes(req.method().as_str().as_bytes())
        .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

    // Buffer body (10 MB limit)
    let body_bytes = axum::body::to_bytes(req.into_body(), 10 * 1024 * 1024)
        .await
        .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

    let upstream_resp = state
        .http_client
        .request(method, &upstream_url)
        .body(body_bytes.to_vec())
        .send()
        .await
        .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

    let status = StatusCode::from_u16(upstream_resp.status().as_u16())
        .unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);

    let mut builder = Response::builder().status(status);

    // Forward non-hop-by-hop headers from upstream
    for (name, value) in upstream_resp.headers() {
        if !is_hop_by_hop(name.as_str()) {
            if let (Ok(n), Ok(v)) = (
                HeaderName::from_str(name.as_str()),
                HeaderValue::from_bytes(value.as_bytes()),
            ) {
                builder = builder.header(n, v);
            }
        }
    }

    let body = upstream_resp
        .bytes()
        .await
        .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

    Ok(builder
        .body(Body::from(body))
        .expect("Upstream response construction cannot fail"))
}

fn inject_receipt_header(response: Response, receipt_json: &str) -> Result<Response> {
    let receipt_b64 = BASE64.encode(receipt_json);
    let (mut parts, body) = response.into_parts();
    parts.headers.insert(
        HeaderName::from_static(HEADER_PAYMENT_RECEIPT),
        HeaderValue::from_str(&receipt_b64).unwrap_or(HeaderValue::from_static("encode-error")),
    );
    parts.headers.insert(
        HeaderName::from_static(HEADER_PAYGATE_VERSION),
        HeaderValue::from_static("0.1.0"),
    );
    Ok(Response::from_parts(parts, body))
}

fn is_hop_by_hop(name: &str) -> bool {
    matches!(
        name.to_lowercase().as_str(),
        "connection"
            | "keep-alive"
            | "proxy-authenticate"
            | "proxy-authorization"
            | "te"
            | "trailer"
            | "transfer-encoding"
            | "upgrade"
            // Strip our own payment headers so upstream never sees them
            | "x-payment-token"
            | "x-payment-required"
            | "x-payment-instructions"
    )
}