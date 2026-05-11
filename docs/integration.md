# Frontend & Upstream Integration

## Overview
This document outlines the frontend integration and the dummy upstream API data structure used in the PayGate machine-to-machine payment infrastructure.

## Dummy API (`dummy_api/v1/data.json`)
We created a static JSON file acting as the response from the simple Python server (Terminal 2). This provides the upstream data that the Rust proxy serves to the Agent once the Solana x402 payment is verified.

```json
{
  "status": "success",
  "metadata": {
    "provider": "PayGate Premium Data Services",
    "timestamp": "2026-05-11T13:38:00Z"
  },
  "data": {
    "location": "Bhagalpur, Bihar",
    "temperature": "32°C",
    "humidity": "45%",
    "condition": "Clear Sky - Optimal for Solar Compute"
  }
}
```

## Flow Dashboard (`dashboard/index.html`)
The frontend dashboard has been completely revamped to visualize the autonomous payment flow. 

### Architecture & Constraints
- **Zero Proxy Modification:** The frontend does not communicate with the Rust proxy or the Node.js agent. It solely relies on on-chain data.
- **On-Chain Polling:** Using `@solana/web3.js`, the dashboard continuously polls the Solana Devnet for the specific Merchant Wallet (`6cQkrSyciDbBMDZj5x5ArHTgaqHgV8J74TQy8LwYML28`) and USDC mint (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`).
- **Trigger Mechanism:** When a balance increase is detected on the blockchain, the dashboard fires an event to simulate the off-chain proxy operations visually.

### UI/UX Design
- Built with **Tailwind CSS** (via CDN for simplicity).
- Cyberpunk / High-Tech aesthetic (Dark mode, Neon Blue `#0ea5e9` and Neon Green `#22c55e` accents).
- **Animation Sequence:**
  1. Agent Paid (Blue)
  2. x402 Verified (Blue)
  3. USDC Received (Green)
  4. Dodo Fiat Conversion Triggered (Blue)
  5. INR Settled (Green)
- **Live Logs:** An auto-scrolling log terminal tracks connection status, balance changes, and flow progression.

### Testing
To test the visual flow without executing a real on-chain transaction, you can open the browser console and run:
```javascript
window.simulatePayment()
```
