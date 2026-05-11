import React from "react";
import { Shield, Database, Server, Lock, Unlock } from 'lucide-react';
import { useState } from 'react';

export default function ArchitectureSection() {
  const [unlocked, setUnlocked] = useState(false);

  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">The Glass Box Architecture</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            The Weather API is a "dumb" server — it has no payment code, no wallets, no Stripe.
            The Rust Proxy wraps it like a glass box. The outside world can only talk to the proxy.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Visual diagram */}
          <div className="relative">
            {/* Glass box outer */}
            <div
              className="relative border-2 border-dashed border-amber-500/40 rounded-2xl p-8 bg-amber-500/5 transition-all duration-700 cursor-pointer group"
              onClick={() => setUnlocked(u => !u)}
            >
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-900 px-3 py-1 text-amber-400 text-xs font-mono border border-amber-500/30 rounded-full">
                PayGate Rust Proxy (The Glass Box)
              </div>

              {/* Lock indicator */}
              <div className={`absolute -top-3 right-4 transition-all duration-500 ${unlocked ? 'text-green-400' : 'text-amber-400'}`}>
                {unlocked ? <Unlock size={16} /> : <Lock size={16} />}
              </div>

              {/* Inner API */}
              <div className="flex flex-col items-center gap-3 py-6">
                <div className="flex items-center gap-3 bg-sky-500/10 border border-sky-500/30 rounded-xl px-6 py-4">
                  <Database size={24} className="text-sky-400" />
                  <div>
                    <div className="text-white font-semibold text-sm">Mumbai Weather API</div>
                    <div className="text-slate-500 text-xs">"Dumb" server — zero payment code</div>
                  </div>
                </div>
                <div className="text-slate-500 text-xs text-center">
                  Unmodified. No wallets. No Stripe. No crypto.
                </div>
              </div>

              {/* Shield overlay when locked */}
              <div className={`absolute inset-0 rounded-2xl flex items-center justify-center transition-all duration-500 ${unlocked ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                <div className="text-amber-400/20">
                  <Shield size={80} />
                </div>
              </div>
            </div>

            <p className="text-center text-slate-500 text-xs mt-3">Click to toggle lock state</p>

            {/* Arrow from outside */}
            <div className="flex items-center gap-3 mt-6">
              <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-3 py-2">
                <Server size={16} className="text-cyan-400" />
                <span className="text-cyan-400 text-xs font-mono">AI Agent (NY)</span>
              </div>
              <div className="flex-1 flex items-center">
                <div className="flex-1 h-px bg-gradient-to-r from-cyan-500/50 to-amber-500/50" />
                <div className="text-xs text-slate-500 mx-2">→</div>
              </div>
              <div className="text-amber-400 text-xs font-mono">Proxy Only</div>
            </div>
          </div>

          {/* Explanation cards */}
          <div className="space-y-4">
            {[
              {
                step: '01',
                color: 'cyan',
                title: 'Deploy the Proxy',
                body: 'You deploy PayGate as a reverse proxy in front of your existing API. Your API URL stays the same — you just route traffic through the proxy first.',
              },
              {
                step: '02',
                color: 'amber',
                title: 'Proxy = The Monetization Layer',
                body: 'The proxy holds all the payment logic: x402 response generation, Dodo Payments integration, Solana tx verification. Your API touches none of this.',
              },
              {
                step: '03',
                color: 'green',
                title: 'API Stays Clean',
                body: 'The underlying API never changes. No payment SDK, no wallet, no API keys. It just receives forwarded requests from the proxy — only after payment is verified.',
              },
              {
                step: '04',
                color: 'emerald',
                title: 'You Get Paid in INR',
                body: 'Dodo Payments monitors the Solana address, converts USDC → INR at settlement, and deposits directly into your Indian bank account.',
              },
            ].map(({ step, color, title, body }) => (
              <div
                key={step}
                className={`flex gap-4 p-4 rounded-xl border transition-all duration-200 hover:scale-[1.01]
                  border-slate-700 bg-slate-800/40 hover:bg-slate-800/70`}
              >
                <div
                  className={`text-xs font-bold font-mono px-2 py-1 rounded-lg h-fit shrink-0
                    ${color === 'cyan' ? 'text-cyan-400 bg-cyan-400/10 border border-cyan-400/20' : ''}
                    ${color === 'amber' ? 'text-amber-400 bg-amber-400/10 border border-amber-400/20' : ''}
                    ${color === 'green' ? 'text-green-400 bg-green-400/10 border border-green-400/20' : ''}
                    ${color === 'emerald' ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-400/20' : ''}
                  `}
                >
                  {step}
                </div>
                <div>
                  <div className="text-white font-semibold text-sm mb-1">{title}</div>
                  <div className="text-slate-400 text-xs leading-relaxed">{body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
