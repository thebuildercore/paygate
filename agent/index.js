const { Connection, Keypair, PublicKey, Transaction } = require('@solana/web3.js');
const { createTransferCheckedInstruction, getAssociatedTokenAddress } = require('@solana/spl-token');
const axios = require('axios');
require('dotenv').config();

const connection = new Connection(process.env.RPC_URL, 'confirmed');
const agentKeypair = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(process.env.AGENT_PRIVATE_KEY)));

async function fetchPaidData(path) {
    const url = `${process.env.PROXY_URL}${path}`;
    
    console.log(`🤖 Agent: Attempting to fetch ${path}...`);

    try {
        // 1. First Knock (Will get 402)
        await axios.get(url);
    } catch (error) {
        if (error.response && error.response.status === 402) {
            console.log("💰 Proxy: Payment Required! Parsing invoice...");
            const instructions = error.response.data.payment_instructions;
            
            // 2. Pay the Toll
            const txSignature = await payInvoice(instructions);
            console.log(`✅ Payment Sent! Tx: ${txSignature}`);

            // 3. Second Knock (With the Receipt)
            console.log("🔓 Retrying request with payment token...");
            const finalResponse = await axios.get(url, {
                headers: {
                    'X-Payment-Token': `${instructions.invoice_id}:${txSignature}`
                }
            });

            console.log("📊 Data Received:", finalResponse.data);
        } else {
            console.error("❌ Error:", error.message);
        }
    }
}

async function payInvoice(instr) {
    const mint = new PublicKey(instr.token_mint);
    const recipient = new PublicKey(instr.recipient);
    const amount = BigInt(instr.amount);

    const fromAta = await getAssociatedTokenAddress(mint, agentKeypair.publicKey);
    const toAta = await getAssociatedTokenAddress(mint, recipient);

    const tx = new Transaction().add(
        createTransferCheckedInstruction(
            fromAta, mint, toAta, agentKeypair.publicKey, amount, 6
        )
    );

    return await connection.sendTransaction(tx, [agentKeypair], { skipPreflight: false });
}

fetchPaidData('/v1/data');