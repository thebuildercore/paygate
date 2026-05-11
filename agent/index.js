// const { Connection, Keypair, PublicKey, Transaction } = require('@solana/web3.js');
// const { createTransferCheckedInstruction, getAssociatedTokenAddress } = require('@solana/spl-token');
// const axios = require('axios');
// require('dotenv').config();

// const connection = new Connection(process.env.RPC_URL, 'confirmed');
// const agentKeypair = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(process.env.AGENT_PRIVATE_KEY)));

// async function fetchPaidData(path) {
//     const url = `${process.env.PROXY_URL}${path}`;
    
//     console.log(`🤖 Agent: Attempting to fetch ${path}...`);

//     try {
//         // 1. First Knock (Will get 402)
//         await axios.get(url);
//     } catch (error) {
//         if (error.response && error.response.status === 402) {
//             console.log("💰 Proxy: Payment Required! Parsing invoice...");
//             const instructions = error.response.data.payment_instructions;
            
//             // 2. Pay the Toll
//             const txSignature = await payInvoice(instructions);
//             console.log(`✅ Payment Sent! Tx: ${txSignature}`);

//             // wait 5 seconds for solana confirmation
//             console.log("⏳ Waiting for on-chain finality...");
//             await new Promise(resolve => setTimeout(resolve, 5000));

//             // 3. Second Knock (With the Receipt)
//             console.log("🔓 Retrying request with payment token...");
//             const finalResponse = await axios.get(url, {
//                 headers: {
//                     'X-Payment-Token': `${instructions.invoice_id}:${txSignature}`
//                 }
//             });

//             console.log("📊 Data Received:", finalResponse.data);
//         } else {
//             console.error("❌ Error:", error.message);
//         }
//     }
// }

// async function payInvoice(instr) {
//     const mint = new PublicKey(instr.token_mint);
//     const recipient = new PublicKey(instr.recipient);
//     const amount = BigInt(instr.amount);

//     const fromAta = await getAssociatedTokenAddress(mint, agentKeypair.publicKey);
//     const toAta = await getAssociatedTokenAddress(mint, recipient);

//     const tx = new Transaction().add(
//         createTransferCheckedInstruction(
//             fromAta, mint, toAta, agentKeypair.publicKey, amount, 6
//         )
//     );

//     return await connection.sendTransaction(tx, [agentKeypair], { skipPreflight: false });
// }

// fetchPaidData('/v1/data');


/**
 * PayGate AI Agent — index.js
 *
 * Demonstrates the full x402 payment flow:
 *   1. Hit the proxy → get 402 with payment instructions
 *   2. Build + sign Solana USDC transfer (with invoice_id as memo)
 *   3. Poll for on-chain confirmation (devnet is slow — up to 30s)
 *   4. Retry the original request with X-Payment-Token header
 */

const {
    Connection,
    Keypair,
    PublicKey,
    Transaction,
    TransactionInstruction,
    SystemProgram,
} = require('@solana/web3.js');
const {
    createTransferCheckedInstruction,
    getAssociatedTokenAddress,
} = require('@solana/spl-token');
const axios = require('axios');
require('dotenv').config();

// ── Setup ────────────────────────────────────────────────────────────────────

const connection = new Connection(
    process.env.RPC_URL || 'https://api.devnet.solana.com',
    'confirmed'
);

const agentKeypair = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(process.env.AGENT_PRIVATE_KEY))
);

const PROXY_URL = process.env.PROXY_URL || 'http://localhost:8080';

console.log(`🤖 Agent wallet: ${agentKeypair.publicKey.toBase58()}`);

// ── Main flow ────────────────────────────────────────────────────────────────

async function fetchPaidData(path) {
    const url = `${PROXY_URL}${path}`;
    console.log(`\n🤖 Requesting: ${url}`);

    // ── Step 1: First request — expect 402 ───────────────────────────────────
    let instructions;
    try {
        const resp = await axios.get(url);
        // If we get 200 here something is misconfigured — proxy should 402 us
        console.log('⚠️  Got 200 on first request — is the proxy running?');
        console.log(resp.data);
        return;
    } catch (err) {
        if (!err.response || err.response.status !== 402) {
            throw new Error(`Unexpected error on first request: ${err.message}`);
        }

        console.log('💰 Got 402 — parsing payment instructions...');
        const data = err.response.data;

        // The instructions live in the JSON body under payment_instructions
        instructions = data.payment_instructions;
        if (!instructions) {
            throw new Error('402 response missing payment_instructions field');
        }

        console.log(`   Invoice ID : ${instructions.invoice_id}`);
        console.log(`   Amount     : ${instructions.amount_display}`);
        console.log(`   Recipient  : ${instructions.recipient}`);
        console.log(`   Expires at : ${instructions.expires_at}`);
        console.log(`   Memo       : ${instructions.memo}`);
    }

    // ── Step 2: Pay the invoice on Solana ────────────────────────────────────
    console.log('\n💸 Building Solana USDC transfer...');
    let txSignature;
    try {
        txSignature = await payInvoice(instructions);
    } catch (err) {
        throw new Error(`Payment failed: ${err.message}`);
    }
    console.log(`✅ Transaction sent: ${txSignature}`);
    console.log(`   https://explorer.solana.com/tx/${txSignature}?cluster=devnet`);

    // ── Step 3: Poll for confirmation ────────────────────────────────────────
    console.log('\n⏳ Waiting for on-chain confirmation (devnet can take 15-30s)...');
    try {
        await waitForConfirmation(connection, txSignature, 45_000);
    } catch (err) {
        throw new Error(`Confirmation timeout: ${err.message}`);
    }

    // ── Step 4: Retry with payment token ─────────────────────────────────────
    console.log('\n🔓 Retrying request with X-Payment-Token...');
    const paymentToken = `${instructions.invoice_id}:${txSignature}`;

    try {
        const resp = await axios.get(url, {
            headers: {
                'X-Payment-Token': paymentToken,
            },
        });

        console.log('\n📊 Success! Response:');
        console.log(JSON.stringify(resp.data, null, 2));

        // Show receipt if proxy attached one
        const receipt = resp.headers['x-payment-receipt'];
        if (receipt) {
            const decoded = JSON.parse(
                Buffer.from(receipt, 'base64').toString('utf-8')
            );
            console.log('\n🧾 Payment receipt:', decoded);
        }
    } catch (err) {
        if (err.response) {
            console.error('❌ Proxy rejected payment:');
            console.error(`   Status : ${err.response.status}`);
            console.error(`   Body   : ${JSON.stringify(err.response.data, null, 2)}`);
        } else {
            throw err;
        }
    }
}

// ── Solana payment ────────────────────────────────────────────────────────────

async function payInvoice(instr) {
    const mint      = new PublicKey(instr.token_mint);
    const recipient = new PublicKey(instr.recipient);
    const amount    = BigInt(instr.amount);     // already in micro-USDC

    const fromAta = await getAssociatedTokenAddress(mint, agentKeypair.publicKey);
    const toAta   = await getAssociatedTokenAddress(mint, recipient);

    const tx = new Transaction();

    // Core USDC transfer
    tx.add(
        createTransferCheckedInstruction(
            fromAta,
            mint,
            toAta,
            agentKeypair.publicKey,
            amount,
            6  // USDC decimals
        )
    );

    // Memo instruction — proxy verifier reads this to match the invoice
    if (instr.memo) {
        tx.add(buildMemoInstruction(instr.memo, agentKeypair.publicKey));
    }

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = agentKeypair.publicKey;

    return connection.sendTransaction(tx, [agentKeypair], {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
    });
}

/**
 * Build a Solana Memo program instruction.
 * The proxy's verifier reads this to match the transaction to the invoice.
 */
function buildMemoInstruction(memo, signer) {
    const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
    return new TransactionInstruction({
        keys: [{ pubkey: signer, isSigner: true, isWritable: false }],
        programId: MEMO_PROGRAM_ID,
        data: Buffer.from(memo, 'utf-8'),
    });
}

// ── Confirmation polling ──────────────────────────────────────────────────────

/**
 * Poll getSignatureStatus until confirmed/finalized or timeout.
 * Devnet averages 10-20s. We give it 45s before giving up.
 */
async function waitForConfirmation(connection, txSignature, maxWaitMs = 45_000) {
    const start = Date.now();
    const POLL_INTERVAL_MS = 2_000;

    while (Date.now() - start < maxWaitMs) {
        const elapsed = ((Date.now() - start) / 1000).toFixed(1);

        const statusResp = await connection.getSignatureStatus(txSignature, {
            searchTransactionHistory: true,
        });

        const status = statusResp?.value;

        if (status?.err) {
            throw new Error(
                `Transaction failed on-chain: ${JSON.stringify(status.err)}`
            );
        }

        const conf = status?.confirmationStatus;
        if (conf === 'confirmed' || conf === 'finalized') {
            console.log(`   ✓ ${conf} after ${elapsed}s`);
            return;
        }

        process.stdout.write(`   ⏳ ${elapsed}s — status: ${conf ?? 'pending'}\r`);
        await sleep(POLL_INTERVAL_MS);
    }

    throw new Error(`Confirmation timeout after ${maxWaitMs / 1000}s`);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ── Entry point ───────────────────────────────────────────────────────────────

fetchPaidData('/v1/data').catch(err => {
    console.error('\n💥 Fatal error:', err.message);
    process.exit(1);
});