// Create a file called gen.js and run: node gen.js
const { Keypair } = require('@solana/web3.js');

const pair = Keypair.generate();
console.log("PUBLIC_KEY:", pair.publicKey.toBase58());
console.log("PRIVATE_KEY (Copy this to .env):", `[${pair.secretKey.toString()}]`);