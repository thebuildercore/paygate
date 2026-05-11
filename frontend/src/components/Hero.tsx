import React from "react";
import { useEffect, useState } from 'react';
import { Zap, Globe, Shield } from 'lucide-react';

const words = ['AI Agents', 'Autonomous Systems', 'Automated Fiat Conversion'];

export default function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setWordIndex(i => (i + 1) % words.length);
        setVisible(true);
      }, 400);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative overflow-hidden pt-24 pb-16 px-6 text-center">
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

      {/* Glow blob */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full px-4 py-1.5 text-cyan-400 text-sm font-medium mb-8 backdrop-blur-sm">
          <Zap size={14} />
          Solana USDC · x402 Protocol · Dodo Payments
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
          <span className="text-white">PayGate</span>
          <br />
          <span className="text-slate-400 text-3xl md:text-4xl font-normal">Autonomous payments for</span>
          <br />
          <span
            className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent transition-all duration-300"
            style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(8px)', display: 'inline-block' }}
          >
            {words[wordIndex]}
          </span>
        </h1>

        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
          A Rust proxy that intercepts API requests, generates a Solana USDC micropayment invoice
          via Dodo Payments, and grants access only after on-chain verification — zero payment
          code required from the API owner.
        </p>

        <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-400">
          {[
            { icon: <Shield size={16} />, text: 'Retrofit any API with payments' },
            { icon: <Globe size={16} />, text: 'USDC in → INR out, cross-border' },
            { icon: <Zap size={16} />, text: 'Sub-cent micropayments at machine speed' },
          ].map(({ icon, text }) => (
            <div key={text} className="flex items-center gap-2">
              <span className="text-cyan-400">{icon}</span>
              {text}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
