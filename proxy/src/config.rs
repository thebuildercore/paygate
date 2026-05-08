use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::{collections::HashMap, env, time::Duration};

/// Top-level gateway configuration.
/// Loaded once at startup from environment variables + optional config file.
#[derive(Debug, Clone)]
pub struct Config {
    /// Address this proxy listens on
    pub listen_addr: String,

    /// Default upstream to forward to when no route-level override
    pub upstream_base_url: String,

    /// Solana wallet that receives USDC payments
    pub merchant_wallet: String,

    /// Solana RPC endpoint (devnet for hackathon, mainnet for prod)
    pub solana_rpc_url: String,

    /// USDC SPL token mint address (devnet or mainnet)
    pub usdc_mint: String,

    /// How long an unpaid invoice stays valid (seconds)
    pub invoice_ttl_secs: u64,

    /// Route-specific pricing rules (path prefix → price in USDC micro-units)
    pub routes: Vec<RouteConfig>,

    /// Optional Dodo Payments API key for fiat off-ramp webhooks
    pub dodo_api_key: Option<String>,

    /// Payment verification mode
    pub verify_mode: VerifyMode,
}

#[derive(Debug, Clone)]
pub struct RouteConfig {
    /// Path prefix this rule applies to (e.g. "/v1/inference")
    pub path_prefix: String,

    /// Price in USDC (micro-units: 1 USDC = 1_000_000)
    pub price_lamports: u64,

    /// Human-readable description shown in the 402 payload
    pub description: String,

    /// Override upstream URL for this route (optional)
    pub upstream_override: Option<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum VerifyMode {
    /// Check Solana on-chain for real payment (production)
    OnChain,
    /// Accept any payment signature without chain check (demo/dev)
    Simulation,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        // Load .env if present (dev convenience)
        let _ = dotenvy::dotenv();

        let listen_addr = env::var("PAYGATE_LISTEN_ADDR")
            .unwrap_or_else(|_| "0.0.0.0:8080".to_string());

        let upstream_base_url = env::var("PAYGATE_UPSTREAM_URL")
            .unwrap_or_else(|_| "http://localhost:9000".to_string());

        let merchant_wallet = env::var("PAYGATE_MERCHANT_WALLET")
            .unwrap_or_else(|_| "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU".to_string());

        let solana_rpc_url = env::var("SOLANA_RPC_URL")
            .unwrap_or_else(|_| "https://api.devnet.solana.com".to_string());

        // Devnet USDC mint
        let usdc_mint = env::var("USDC_MINT")
            .unwrap_or_else(|_| "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU".to_string());

        let invoice_ttl_secs = env::var("PAYGATE_INVOICE_TTL_SECS")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(300); // 5 minutes default

        let dodo_api_key = env::var("DODO_API_KEY").ok();

        let verify_mode = match env::var("PAYGATE_VERIFY_MODE")
            .unwrap_or_else(|_| "simulation".to_string())
            .as_str()
        {
            "onchain" => VerifyMode::OnChain,
            _ => VerifyMode::Simulation,
        };

        // Default route table — override via PAYGATE_ROUTES_JSON env var
        let routes = Self::load_routes()?;

        Ok(Config {
            listen_addr,
            upstream_base_url,
            merchant_wallet,
            solana_rpc_url,
            usdc_mint,
            invoice_ttl_secs,
            routes,
            dodo_api_key,
            verify_mode,
        })
    }

    fn load_routes() -> Result<Vec<RouteConfig>> {
        if let Ok(json) = env::var("PAYGATE_ROUTES_JSON") {
            let raw: Vec<RawRouteConfig> = serde_json::from_str(&json)
                .context("Failed to parse PAYGATE_ROUTES_JSON")?;
            return Ok(raw.into_iter().map(RouteConfig::from).collect());
        }

        // Built-in demo routes for hackathon
        Ok(vec![
            RouteConfig {
                path_prefix: "/v1/inference".to_string(),
                price_lamports: 1_000,      // $0.001 USDC
                description: "AI inference call".to_string(),
                upstream_override: None,
            },
            RouteConfig {
                path_prefix: "/v1/embeddings".to_string(),
                price_lamports: 500,        // $0.0005 USDC
                description: "Embedding generation".to_string(),
                upstream_override: None,
            },
            RouteConfig {
                path_prefix: "/v1/data".to_string(),
                price_lamports: 2_000,      // $0.002 USDC
                description: "Data API access".to_string(),
                upstream_override: None,
            },
            RouteConfig {
                path_prefix: "/".to_string(),
                price_lamports: 100,        // $0.0001 USDC — catch-all
                description: "API access".to_string(),
                upstream_override: None,
            },
        ])
    }

    /// Find the most specific matching route for a given path.
    pub fn route_for_path(&self, path: &str) -> &RouteConfig {
        self.routes
            .iter()
            .filter(|r| path.starts_with(&r.path_prefix))
            .max_by_key(|r| r.path_prefix.len())
            .unwrap_or(&self.routes[self.routes.len() - 1])
    }

    pub fn invoice_ttl(&self) -> Duration {
        Duration::from_secs(self.invoice_ttl_secs)
    }
}

// Raw JSON representation for env-based route config
#[derive(Deserialize)]
struct RawRouteConfig {
    path_prefix: String,
    price_usdc: f64,
    description: String,
    upstream_override: Option<String>,
}

impl From<RawRouteConfig> for RouteConfig {
    fn from(r: RawRouteConfig) -> Self {
        RouteConfig {
            path_prefix: r.path_prefix,
            price_lamports: (r.price_usdc * 1_000_000.0) as u64,
            description: r.description,
            upstream_override: r.upstream_override,
        }
    }
}