mod config;
mod errors;
mod invoice;
mod proxy;
mod state;
mod verifier;

use axum::{routing:: any, Router};
use std::sync::Arc;
use tracing::info;

use crate::{
    config::Config,
    invoice::InvoiceStore,
    state::AppState,
    verifier::PaymentVerifier,
};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    //Initialize standard logging
    tracing_subscriber::fmt::init();
    info!("Starting Paygate x402 Proxy...");

    // 1. Load the configuration from .env
    let config = Config::from_env()?;

    // 2. Initialize in_memore database and solana verifier
    let store = InvoiceStore::new();
    let verifier = Arc::new(PaymentVerifier::new(config.clone()));

    //3. Bundle into shared state
    let state = AppState {
        config: Arc::new(config.clone()),
        store: Arc::new(store),
        verifier,
        http_client: reqwest::Client::new(),
    };

    // 4. Build the Axum router
    // We use `any("/*path")` to intercept absolutely every http method. (GET, POST, etc.)
    // and every route, routing them all through your bouncer(proxy_handler).
    let app = Router::new()
    .route("/*path", any(proxy::proxy_handler))
    .route("/", any(proxy::proxy_handler)) // catch root requests too
    .with_state(state);

    // 5. Start the server
    let listener = tokio::net::TcpListener::bind(&config.listen_addr).await?;
    info!("🚀 PayGate is actively listening on {}", config.listen_addr);

    axum::serve(listener, app).await?;
    Ok(())
}