import React from "react";
import { X, Check } from 'lucide-react';

const rows = [
  { label: 'Payment trigger', traditional: 'Monthly credit card bill', paygate: 'Per-request, sub-cent micropayment' },
  { label: 'Who manages billing', traditional: 'Developer sets up Stripe manually', paygate: 'Proxy handles everything autonomously' },
  { label: 'Agent wallet', traditional: 'No — agent has no funds', paygate: 'Yes — agent holds its own USDC' },
  { label: 'Third-party API access', traditional: 'Pre-negotiated API keys only', paygate: 'Any API, any time, pay-as-you-go' },
  { label: 'Cross-border payout', traditional: 'Stripe holds funds, USD only', paygate: 'Dodo settles in INR to local bank' },
  { label: 'API changes needed', traditional: 'Yes — integrate payment SDK', paygate: 'None — API stays unchanged' },
  { label: 'Minimum viable payment', traditional: '$0.30+ (Stripe fee floor)', paygate: '$0.001 (Solana USDC)' },
];

export default function ComparisonSection() {
  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">PayGate vs. Traditional AI Billing</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Platforms like OpenAI use human-centric monthly invoicing via Stripe. They don't give
            the agent its own wallet to autonomously pay third-party resources.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-3 bg-slate-800/60 border-b border-slate-700 text-xs font-semibold uppercase tracking-wider">
            <div className="px-5 py-3 text-slate-400" />
            <div className="px-5 py-3 text-slate-400">Traditional (Stripe / OpenAI)</div>
            <div className="px-5 py-3 text-cyan-400">PayGate + Dodo</div>
          </div>
          {rows.map((row, i) => (
            <div
              key={row.label}
              className={`grid grid-cols-3 border-b border-slate-800 hover:bg-slate-800/30 transition-colors ${i === rows.length - 1 ? 'border-b-0' : ''}`}
            >
              <div className="px-5 py-3.5 text-slate-300 text-sm">{row.label}</div>
              <div className="px-5 py-3.5 flex items-center gap-2">
                <X size={14} className="text-red-400 shrink-0" />
                <span className="text-slate-500 text-xs">{row.traditional}</span>
              </div>
              <div className="px-5 py-3.5 flex items-center gap-2">
                <Check size={14} className="text-emerald-400 shrink-0" />
                <span className="text-emerald-300 text-xs">{row.paygate}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
