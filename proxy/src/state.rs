use std::sync::Arc;
use crate::{
    config::Config,
    invoice::InvoiceStore,
    verifier::PaymentVerifier,
};

/// Global application state shared across handlers
#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Config>,
    pub store: Arc<InvoiceStore>,
    pub verifier: Arc<PaymentVerifier>,
    pub http_client: reqwest::Client,
}