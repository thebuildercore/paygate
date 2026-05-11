import React from "react";
import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

const CODE_STEPS = [
  {
    step: 1,
    title: 'Blind Knock',
    color: 'cyan',
    code: `// Step 1: Try to fetch data (no payment yet)
const response = await fetch(
  'http://localhost:8080/api/weather'
);
// Expect: 402 Payment Required`,
  },
  {
    step: 2,
    title: 'Parse Invoice',
    color: 'amber',
    code: `// Step 2: Parse the x402 invoice from headers
if (response.status === 402) {
  const invoice = JSON.parse(
    response.headers.get('x402-payment')
  );
  // invoice.amount     => "0.001"
  // invoice.currency   => "USDC"
  // invoice.address    => "7Xf9...k3mR"
}`,
  },
  {
    step: 3,
    title: 'Pay the Toll',
    color: 'green',
    code: `// Step 3: Sign & broadcast Solana USDC transfer
import { Connection, Keypair } from '@solana/web3.js';
import { createTransferInstruction } from '@solana/spl-token';

const tx = new Transaction().add(
  createTransferInstruction(
    agentUSDCTokenAccount,
    new PublicKey(invoice.address),
    agentKeypair.publicKey,
    1000 // 0.001 USDC (6 decimals)
  )
);

const signature = await sendAndConfirmTransaction(
  connection, tx, [agentKeypair]
);`,
  },
  {
    step: 4,
    title: 'VIP Retry',
    color: 'emerald',
    code: `// Step 4: Retry with transaction signature proof
const data = await fetch(
  'http://localhost:8080/api/weather',
  {
    headers: {
      'L402-Signature': signature,
    }
  }
);

const weather = await data.json();
// => { forecast: { mumbai: { temp_c: 31 ... } } }`,
  },
];

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      onClick={copy}
      className="p-1.5 rounded text-slate-500 hover:text-white hover:bg-slate-700 transition-colors"
    >
      {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
    </button>
  );
}

const COLOR_MAP: Record<string, string> = {
  cyan: 'border-cyan-500/40 bg-cyan-500/5 text-cyan-400',
  amber: 'border-amber-500/40 bg-amber-500/5 text-amber-400',
  green: 'border-green-500/40 bg-green-500/5 text-green-400',
  emerald: 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400',
};

export default function AgentCodeSection() {
  const [active, setActive] = useState(0);

  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">The Agent's 4-Step Loop</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Any AI agent interacting with a PayGate-protected endpoint must implement this exact sequence.
            The loop is simple, stateless, and language-agnostic.
          </p>
        </div>

        <div className="grid md:grid-cols-5 gap-6">
          {/* Step selector */}
          <div className="md:col-span-2 space-y-3">
            {CODE_STEPS.map((s, i) => (
              <button
                key={s.step}
                onClick={() => setActive(i)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200
                  ${active === i
                    ? `${COLOR_MAP[s.color]} scale-[1.02]`
                    : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:bg-slate-800/70'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`text-lg font-bold font-mono ${active === i ? '' : 'text-slate-600'}`}>
                    {s.step}
                  </span>
                  <div>
                    <div className={`font-semibold text-sm ${active === i ? 'text-white' : ''}`}>{s.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {['Try without payment', 'Read the x402 invoice', 'Sign Solana USDC tx', 'Send TxID for access'][i]}
                    </div>
                  </div>
                </div>
              </button>
            ))}

            <div className="mt-4 p-4 bg-slate-800/40 border border-slate-700 rounded-xl">
              <div className="text-xs text-slate-500 font-mono leading-relaxed">
                <div className="text-slate-400 font-semibold mb-2">Protocol: x402 + L402</div>
                <div>Status used: <span className="text-amber-400">402</span></div>
                <div>Network: <span className="text-green-400">Solana mainnet</span></div>
                <div>Token: <span className="text-cyan-400">USDC (SPL)</span></div>
                <div>Header: <span className="text-cyan-400">L402-Signature</span></div>
              </div>
            </div>
          </div>

          {/* Code panel */}
          <div className="md:col-span-3">
            <div className="bg-[#0d1117] rounded-2xl border border-slate-700 overflow-hidden h-full">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-700">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                  <span className="ml-2 text-slate-500 text-xs font-mono">agent.ts — Step {CODE_STEPS[active].step}/4</span>
                </div>
                <CopyButton code={CODE_STEPS[active].code} />
              </div>
              <pre className="p-5 text-xs font-mono text-slate-300 leading-relaxed whitespace-pre-wrap overflow-auto transition-all duration-200">
                {CODE_STEPS[active].code}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
