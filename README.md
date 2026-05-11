# ⚡️ PayGate: Autonomous M2M Payment Infrastructure

> **API users worldwide pay in crypto ➔ Developers earn per call ➔ USDC converts to Fiat ➔ Settled directly to bank accounts. Zero crypto knowledge required by the API developer.**

PayGate is an automated, decentralized payment gateway designed for the AI era. It leverages the **x402 (L402) protocol** on the Solana blockchain to allow autonomous AI agents to pay for API access instantly, while using **Dodo Payments** to automatically off-ramp that crypto into local fiat (INR) for the developer.

---

## 🧠 The Problem
AI Agents are autonomous, but they don't have credit cards. When an AI hits a premium API paywall, it gets stuck. On the flip side, Web2 developers want to monetize their data but don't want the headache of managing crypto wallets, smart contracts, or volatile token swaps.

## 🚀 The Solution
PayGate sits in front of *any* existing API as a blazingly fast Rust reverse proxy. 
1. **The Paywall:** It intercepts unauthorized requests and issues an HTTP `402 Payment Required` with a Solana Devnet invoice.
2. **The Agent:** The AI agent autonomously parses the invoice and pays in USDC via Solana.
3. **The Verification:** The proxy verifies the on-chain signature in milliseconds and unlocks the API data.
4. **The Settlement:** The proxy asynchronously triggers a Dodo Payments webhook, automatically converting the received USDC into Fiat (INR) and settling it to the developer's bank account.

**The result? AI pays in crypto. You get paid in cash. 100% automated.**

---

## 🏗️ Architecture & Stack

Our architecture is highly decoupled for maximum security and zero-latency data delivery.

* **Backend Proxy (`Rust` / `Axum`):** A high-performance reverse proxy that enforces the x402 paywall and verifies Solana on-chain transactions.
* **Upstream API (`Python`):** A standard dummy server representing any Web2 developer's existing infrastructure.
* **AI Agent (`Node.js`):** An autonomous script utilizing `@solana/web3.js` to handle invoices and execute programmatic payments.
* **Command Center UI (`Next.js App Router` / `Tailwind`):** A frontend dashboard that purely acts as an **On-Chain Observer**. It polls the Solana Devnet balance to trigger visual timelines and streams terminal logs via Server-Sent Events (SSE).

---

## 💻 Running the Local Demo

Want to see the magic happen? Follow these steps to run the exact environment used in our demo video.

### Prerequisites
* Rust / Cargo
* Node.js & npm
* Python 3
* A Dodo Payments Test API Key (`test_...`)

### Step 1: Start the Upstream API (The Web2 Data)
This represents the valuable data the AI wants to buy.
```bash
cd dummy_api
mkdir -p v1
echo '{"status": "success", "data": "Bhagalpur Premium Weather: 32°C, Humidity 45%"}' > v1/data
python3 -m http.server 9000
```

### Step 2: Start the PayGate Rust Proxy
This protects the upstream API. Set up your `.env` first:
```bash
# proxy/.env
SOLANA_RPC_URL=[https://api.devnet.solana.com](https://api.devnet.solana.com)
MERCHANT_WALLET=Your_Devnet_Wallet_Address
DODO_API_KEY=test_your_dodo_key
```
```bash
cd proxy
cargo run
# Runs on localhost:8080
```

### Step 3: Start the Next.js Dashboard
```bash
# frontend/.env.local
NEXT_PUBLIC_AGENT_WALLET=Your_Devnet_Wallet_Address
```
```bash
cd frontend
npm install
npm run dev
# Runs on localhost:3000
```

### Step 4: The One-Click Demo
1. Open `http://localhost:3000` in your browser.
2. Click **"Run AI Agent"**.
3. Watch the terminal stream live logs as the Node.js agent hits the 402 paywall, pays via Devnet, and retries.
4. Watch the Next.js UI detect the Devnet balance change and trigger the Fiat Settlement visualization!

---

## 🛠️ Built For
This project was built to demonstrate the future of machine-to-machine economics, abstracting away blockchain complexity for both the API consumer (AI) and the API provider (Web2 Developers). 

**Future Roadmap:**
* Deploying the Rust proxy to a DePIN network (e.g., Akash) for 24/7 decentralized uptime.
* Support for dynamic pricing (Oracle-based).
* Native support for programmatic LLM tool-calling.

