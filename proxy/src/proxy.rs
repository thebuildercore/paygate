// use axum::{
//     body::Body,
//     extract::{Request, State},
//     http::{HeaderMap, HeaderName, HeaderValue, StatusCode},
//     response::Response,
// };
// use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
// use std::str::FromStr;
// use tracing::{debug, info, warn};

// use crate::{
//     errors::{PaygateError, Result},
//     invoice::{Invoice, InvoiceStore, PaymentToken},
//     state::AppState,
// };

// /// Payment header names (x402 standard)
// pub const HEADER_PAYMENT_REQUIRED: &str = "x-payment-required";
// pub const HEADER_PAYMENT_INSTRUCTIONS: &str = "x-payment-instructions";
// pub const HEADER_PAYMENT_TOKEN: &str = "x-payment-token";
// pub const HEADER_PAYMENT_RECEIPT: &str = "x-payment-receipt";
// pub const HEADER_PAYGATE_VERSION: &str = "x-paygate-version";

// /// Main proxy handler. This is the hot path — every request goes through here.
// ///
// /// Flow:
// ///   1. Check if X-Payment-Token header is present
// ///      a. Yes → verify → forward upstream → return response with receipt header
// ///      b. No  → generate invoice → return 402 with X-Payment-Instructions
// // pub async fn proxy_handler(
// //     State(state): State<AppState>,
// //     req: Request,
// // ) -> std::result::Result<Response, PaygateError> {
// //     let path = req.uri().path().to_string();
// //     let method = req.method().clone();

// //     debug!(path = %path, method = %method, "Incoming request");

// //     // Find matching route config
// //     let route = state.config.route_for_path(&path).clone();

// //     // Extract payment token if present
// //     let payment_token_raw = req
// //         .headers()
// //         .get(HEADER_PAYMENT_TOKEN)
// //         .and_then(|v| v.to_str().ok())
// //         .map(|s| s.to_string());

// //     match payment_token_raw {
// //         Some(raw_token) => {
// //             // Agent is attempting to pay — verify and forward
// //             handle_paid_request(state, req, raw_token, &path).await
// //         }
// //         None => {
// //             // No payment token — issue 402 with invoice
// //             handle_unpaid_request(state, &path, &route).await
// //         }
// //     }
// // }

// pub async fn proxy_handler(
//     State(state): State<AppState>,
//     req: Request,
// ) -> impl IntoResponse {
//     let payment_token = req.headers()
//         .get("x-payment-token")
//         .and_then(|v| v.to_str().ok())
//         .map(|s| s.to_string());

//     // --- SECOND REQUEST: has payment token ---
//     if let Some(token) = payment_token {
//         // token format: "invoice_id:tx_signature"
//         let parts: Vec<&str> = token.splitn(2, ':').collect();
//         if parts.len() != 2 {
//             return (StatusCode::BAD_REQUEST,
//                 Json(json!({"error": "Malformed X-Payment-Token"}))).into_response();
//         }
//         let invoice_id = parts[0];
//         let tx_sig = parts[1];

//         // Look up the invoice — don't unwrap, handle missing gracefully
//         let invoice = match state.store.get(invoice_id) {
//             Some(inv) => inv,
//             None => {
//                 return (StatusCode::PAYMENT_REQUIRED,
//                     Json(json!({
//                         "error": "Invoice not found or expired",
//                         "hint": "Invoice TTL may have elapsed, request a new one"
//                     }))).into_response();
//             }
//         };

//         // Verify on-chain (or simulation mode)
//         match state.verifier.verify(&invoice, tx_sig).await {
//             Ok(true) => {
//                 // Mark used to prevent replay
//                 state.store.mark_used(invoice_id);
//                 // Forward to upstream
//                 return forward_to_upstream(&state, req).await;
//             }
//             Ok(false) => {
//                 return (StatusCode::PAYMENT_REQUIRED,
//                     Json(json!({"error": "Payment not confirmed on-chain yet",
//                                "hint": "Devnet can take 15-30s, retry"}))).into_response();
//             }
//             Err(e) => {
//                 tracing::error!("Verifier error: {}", e);
//                 return (StatusCode::BAD_GATEWAY,
//                     Json(json!({"error": "Payment verification failed"}))).into_response();
//             }
//         }
//     }

//     // --- FIRST REQUEST: no token, issue 402 ---
//     let invoice = state.store.create_invoice(/* price, recipient */);
//     let invoice_id = invoice.id.clone();
//     state.store.insert(invoice);  // ← this must persist across the two requests

//     (StatusCode::PAYMENT_REQUIRED, Json(json!({
//         "error": "Payment Required",
//         "payment_instructions": {
//             "invoice_id": invoice_id,
//             "recipient": state.config.merchant_wallet,
//             "token_mint": state.config.usdc_mint,
//             "amount": 1000u64,   // 0.001 USDC
//             "network": "solana-devnet"
//         }
//     }))).into_response()
// }

// /// Path A: No payment token present.
// /// Issue a Solana USDC invoice and return HTTP 402.
// async fn handle_unpaid_request(
//     state: AppState,
//     path: &str,
//     route: &crate::config::RouteConfig,
// ) -> std::result::Result<Response, PaygateError> {
//     let invoice = Invoice::new(
//         state.config.merchant_wallet.clone(),
//         state.config.usdc_mint.clone(),
//         route.price_lamports,
//         route.description.clone(),
//         path.to_string(),
//         state.config.invoice_ttl(),
//     );

//     let invoice_id = invoice.id.clone();
//     let x402_payload = invoice.to_x402_payload();

//     state.store.insert(invoice);

//     // Serialize payment instructions to base64 for header safety
//     let instructions_json =
//         serde_json::to_string(&x402_payload).expect("Serialization cannot fail");
//     let instructions_b64 = BASE64.encode(&instructions_json);

//     info!(
//         invoice_id = %invoice_id,
//         path = %path,
//         amount_usdc = %x402_payload.amount_display,
//         "Issued invoice, returning 402"
//     );

//     let body_json = serde_json::json!({
//         "error": "payment_required",
//         "message": format!(
//             "This endpoint costs {}. Send a Solana USDC payment and retry with X-Payment-Token header.",
//             x402_payload.amount_display
//         ),
//         "invoice_id": invoice_id,
//         "payment_instructions": x402_payload,
//         "how_to_pay": {
//             "step_1": "Send the exact USDC amount to the recipient wallet on Solana devnet",
//             "step_2": "Include the invoice_id as the transaction memo",
//             "step_3": "Retry this request with header: X-Payment-Token: <invoice_id>:<tx_signature>",
//             "example_header": format!("X-Payment-Token: {}:YOUR_SOLANA_TX_SIGNATURE", invoice_id)
//         }
//     });

//     let response = Response::builder()
//         .status(StatusCode::PAYMENT_REQUIRED)
//         .header("Content-Type", "application/json")
//         .header(HEADER_PAYMENT_REQUIRED, "true")
//         .header(HEADER_PAYMENT_INSTRUCTIONS, &instructions_b64)
//         .header(HEADER_PAYGATE_VERSION, "0.1.0")
//         .body(Body::from(serde_json::to_string(&body_json).unwrap()))
//         .expect("Response construction cannot fail");

//     Ok(response)
// }

// /// Path B: Payment token present.
// /// Verify the payment, then proxy the request upstream.
// async fn handle_paid_request(
//     state: AppState,
//     req: Request,
//     raw_token: String,
//     path: &str,
// ) -> std::result::Result<Response, PaygateError> {
//     // Parse the payment token
//     let token = PaymentToken::parse(&raw_token).ok_or_else(|| {
//         PaygateError::InvalidPaymentToken(
//             "Malformed token. Expected format: <invoice_id>:<tx_signature>".to_string(),
//         )
//     })?;

//     // Look up the invoice
//     let invoice = state
//         .store
//         .get(&token.invoice_id)
//         .ok_or_else(|| PaygateError::InvoiceNotFound(token.invoice_id.clone()))?;

//     // Verify the payment (simulation or on-chain)
//     state.verifier.verify(&token, &invoice).await?;

//     // Mark invoice as consumed (prevents replay attacks)
//     state.store.mark_paid(&token.invoice_id, token.tx_signature.clone());

//     info!(
//         invoice_id = %token.invoice_id,
//         path = %path,
//         tx = %token.tx_signature,
//         "Payment verified — proxying request upstream"
//     );

//     // Forward the request to upstream
//     let upstream_response = forward_upstream(&state, req, path).await?;

//     // Inject receipt header into upstream response
//     let receipt = serde_json::json!({
//         "invoice_id": token.invoice_id,
//         "tx_signature": token.tx_signature,
//         "status": "paid",
//         "amount": invoice.amount_display,
//     });

//     inject_receipt_header(upstream_response, &serde_json::to_string(&receipt).unwrap())
// }

// /// Strips hop-by-hop headers and forwards the request to the upstream service.
// async fn forward_upstream(
//     state: &AppState,
//     req: Request,
//     path: &str,
// ) -> Result<Response> {
//     let route = state.config.route_for_path(path);
//     let base = route
//         .upstream_override
//         .as_deref()
//         .unwrap_or(&state.config.upstream_base_url);

//     // Reconstruct upstream URL preserving query string
//     let upstream_url = format!("{}{}", base, req.uri());

//     let method = reqwest::Method::from_bytes(req.method().as_str().as_bytes())
//         .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

//     // Collect body bytes
//     let body_bytes = axum::body::to_bytes(req.into_body(), 10 * 1024 * 1024)
//         .await
//         .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

//     // Build upstream request, filtering internal paygate headers
//     let mut upstream_req = state.http_client.request(method, &upstream_url);
//     upstream_req = upstream_req.body(body_bytes.to_vec());

//     let upstream_resp = upstream_req
//         .send()
//         .await
//         .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

//     // Convert reqwest response back to axum Response
//     let status = StatusCode::from_u16(upstream_resp.status().as_u16())
//         .unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);

//     let mut builder = Response::builder().status(status);

//     // Forward upstream headers (excluding hop-by-hop)
//     for (name, value) in upstream_resp.headers() {
//         let name_str = name.as_str();
//         if !is_hop_by_hop(name_str) {
//             if let (Ok(n), Ok(v)) = (
//                 HeaderName::from_str(name_str),
//                 HeaderValue::from_bytes(value.as_bytes()),
//             ) {
//                 builder = builder.header(n, v);
//             }
//         }
//     }

//     let body_bytes = upstream_resp
//         .bytes()
//         .await
//         .map_err(|e| PaygateError::UpstreamError(e.to_string()))?;

//     Ok(builder
//         .body(Body::from(body_bytes))
//         .expect("Response construction cannot fail"))
// }

// fn inject_receipt_header(
//     response: Response,
//     receipt_json: &str,
// ) -> Result<Response> {
//     let receipt_b64 = BASE64.encode(receipt_json);
//     let (mut parts, body) = response.into_parts();
//     parts.headers.insert(
//         HeaderName::from_static(HEADER_PAYMENT_RECEIPT),
//         HeaderValue::from_str(&receipt_b64).unwrap_or(HeaderValue::from_static("error")),
//     );
//     parts.headers.insert(
//         HeaderName::from_static(HEADER_PAYGATE_VERSION),
//         HeaderValue::from_static("0.1.0"),
//     );
//     Ok(Response::from_parts(parts, body))
// }

// fn is_hop_by_hop(name: &str) -> bool {
//     matches!(
//         name.to_lowercase().as_str(),
//         "connection"
//             | "keep-alive"
//             | "proxy-authenticate"
//             | "proxy-authorization"
//             | "te"
//             | "trailer"
//             | "transfer-encoding"
//             | "upgrade"
//     )
// }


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