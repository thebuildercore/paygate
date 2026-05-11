import React, { useState, useEffect } from 'react';
import { Bot, Server, Database, Cpu, Building2, Banknote, ChevronRight, ChevronLeft, Play, RotateCcw } from 'lucide-react';

type ArrowType = 'request' | 'error' | 'payment' | 'success' | 'blocked';

interface Arrow {
  from: string;
  to: string;
  label: string;
  type: ArrowType;
  color: string;
}

type Step = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  code: string;
  active: string[];
  arrows: Arrow[];
};

const STEPS: Step[] = [
  {
    id: 0,
    title: 'The Blind Knock',
    subtitle: 'AI Agent initiates request',
    description:
      'The NY AI Agent fires a plain GET request to the Mumbai Weather API endpoint. No API key, no payment proof — just a raw HTTP call seeking agricultural forecast data.',
    code: `GET /forecast/mumbai HTTP/1.1\nHost: mumbai-weather-api.com\n// No auth headers`,
    active: ['agent'],
    arrows: [{ from: 'agent', to: 'proxy', label: 'GET /forecast/mumbai', type: 'request', color: '#06b6d4' }],
  },
  {
    id: 1,
    title: 'Proxy Intercepts',
    subtitle: 'Rust proxy blocks & calls Dodo',
    description:
      'The PayGate Rust Proxy catches the request before it reaches the API. It detects no payment proof and immediately calls Dodo Payments to generate a fresh, one-time Solana USDC address for exactly $0.001.',
    code: `// Proxy backend call to Dodo\nPOST /v1/sessions/create\n{ "amount": "0.001", "currency": "USDC",\n  "network": "solana" }`,
    active: ['proxy', 'dodo'],
    arrows: [
      { from: 'agent', to: 'proxy', label: 'Intercepted', type: 'blocked', color: '#f59e0b' },
      { from: 'proxy', to: 'dodo', label: 'Generate USDC address', type: 'request', color: '#06b6d4' },
    ],
  },
  {
    id: 2,
    title: 'HTTP 402 Response',
    subtitle: 'x402 invoice sent to agent',
    description:
      'The proxy returns a 402 Payment Required response. Embedded in the headers is the standardized x402 JSON invoice — the machine-readable bill containing the Dodo-generated Solana address and exact USDC amount.',
    code: `HTTP/1.1 402 Payment Required\nx402-payment: {\n  "amount": "0.001",\n  "currency": "USDC",\n  "network": "solana",\n  "address": "7Xf9...k3mR"\n}`,
    active: ['proxy', 'agent'],
    arrows: [
      { from: 'proxy', to: 'agent', label: '402 + x402 invoice', type: 'error', color: '#f87171' },
    ],
  },
  {
    id: 3,
    title: 'On-Chain Settlement',
    subtitle: 'Agent signs & broadcasts USDC transfer',
    description:
      'The AI Agent parses the 402 invoice, extracts the address and amount. Using its funded Solana keypair, it programmatically signs and broadcasts a 0.001 USDC SPL token transfer to the Dodo-issued address.',
    code: `// Agent signs Solana tx\nconst tx = new Transaction().add(\n  createTransferInstruction(\n    agentUSDC, dodoAddress,\n    agentKeypair.publicKey, 1000\n  )\n);\nawait sendAndConfirmTransaction(tx);`,
    active: ['agent', 'solana', 'dodo'],
    arrows: [
      { from: 'agent', to: 'solana', label: '0.001 USDC → 7Xf9...k3mR', type: 'payment', color: '#4ade80' },
      { from: 'solana', to: 'dodo', label: 'Tx confirmed', type: 'success', color: '#4ade80' },
    ],
  },
  {
    id: 4,
    title: 'VIP Retry',
    subtitle: 'Agent presents transaction proof',
    description:
      'The Agent retries the original request, this time attaching the blockchain transaction signature in the header. The proxy intercepts again, but now it finds the proof.',
    code: `GET /forecast/mumbai HTTP/1.1\nHost: mumbai-weather-api.com\nL402-Signature: 5KbP...xR9n`,
    active: ['agent', 'proxy'],
    arrows: [
      { from: 'agent', to: 'proxy', label: 'GET + TxID attached', type: 'request', color: '#06b6d4' },
    ],
  },
  {
    id: 5,
    title: 'On-Chain Verification',
    subtitle: 'Proxy confirms payment on Solana',
    description:
      'The Rust Proxy queries the Solana blockchain to verify the transaction signature. It confirms 0.001 USDC landed at the exact Dodo-issued address. Payment verified — open the glass box.',
    code: `// Proxy verifies on Solana RPC\nawait connection.getTransaction(\n  "5KbP...xR9n", { commitment: "confirmed" }\n);\n// Confirms: amount=0.001 USDC ✓\n// address=7Xf9...k3mR ✓`,
    active: ['proxy', 'solana'],
    arrows: [
      { from: 'proxy', to: 'solana', label: 'Verify TxID 5KbP...xR9n', type: 'request', color: '#06b6d4' },
      { from: 'solana', to: 'proxy', label: 'Confirmed ✓', type: 'success', color: '#4ade80' },
    ],
  },
  {
    id: 6,
    title: 'Data Delivered',
    subtitle: 'Agent receives weather data',
    description:
      'The glass box opens. The proxy forwards the request to the Mumbai Weather API and streams the agricultural forecast data back to the NY AI Agent. The API itself never touched a line of payment code.',
    code: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{ "forecast": { "mumbai": {\n  "temp_c": 31, "humidity": 88,\n  "rainfall_mm": 12.4 ... } } }`,
    active: ['proxy', 'api', 'agent'],
    arrows: [
      { from: 'proxy', to: 'api', label: 'Forward request', type: 'request', color: '#06b6d4' },
      { from: 'api', to: 'agent', label: '200 OK + weather data', type: 'success', color: '#4ade80' },
    ],
  },
  {
    id: 7,
    title: 'Fiat Settlement',
    subtitle: 'Dodo converts USDC → INR',
    description:
      'Meanwhile, Dodo Payments detected the 0.001 USDC arriving at its address. It converts the USDC to Indian Rupees at the settlement interval and wires the INR directly to the Mumbai startup\'s local bank account.',
    code: `// Dodo Dashboard event\n{\n  "event": "payment.settled",\n  "usdc_received": 0.001,\n  "inr_deposited": 0.083,\n  "bank": "HDFC **** 4521",\n  "status": "settled"\n}`,
    active: ['dodo', 'bank'],
    arrows: [
      { from: 'dodo', to: 'bank', label: 'USDC → INR wire transfer', type: 'payment', color: '#4ade80' },
    ],
  },
];

const NODE_COLORS: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  agent: { bg: 'bg-slate-800', border: 'border-cyan-500', text: 'text-cyan-400', glow: 'shadow-cyan-500/30' },
  proxy: { bg: 'bg-slate-800', border: 'border-amber-500', text: 'text-amber-400', glow: 'shadow-amber-500/30' },
  dodo: { bg: 'bg-slate-800', border: 'border-violet-500', text: 'text-violet-400', glow: 'shadow-violet-500/30' },
  solana: { bg: 'bg-slate-800', border: 'border-green-500', text: 'text-green-400', glow: 'shadow-green-500/30' },
  api: { bg: 'bg-slate-800', border: 'border-sky-500', text: 'text-sky-400', glow: 'shadow-sky-500/30' },
  bank: { bg: 'bg-slate-800', border: 'border-emerald-500', text: 'text-emerald-400', glow: 'shadow-emerald-500/30' },
};

interface Node {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  location?: string;
}

const NODES: Node[] = [
  { id: 'agent', label: 'AI Agent', sublabel: 'NY Client', icon: <Bot size={22} />, location: 'New York, USA' },
  { id: 'proxy', label: 'Rust Proxy', sublabel: 'PayGate', icon: <Server size={22} />, location: 'Edge / CDN' },
  { id: 'api', label: 'Weather API', sublabel: 'Dumb Server', icon: <Database size={22} />, location: 'Mumbai, India' },
  { id: 'dodo', label: 'Dodo Payments', sublabel: 'Payment Rail', icon: <Cpu size={22} />, location: 'Mumbai, India' },
  { id: 'solana', label: 'Solana', sublabel: 'L1 Blockchain', icon: <Zap size={22} />, location: 'Decentralized' },
  { id: 'bank', label: 'HDFC Bank', sublabel: 'INR Account', icon: <Banknote size={22} />, location: 'Mumbai, India' },
];

function Zap({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function NodeCard({ node, active }: { node: Node; active: boolean }) {
  const colors = NODE_COLORS[node.id];
  return (
    <div
      className={`relative flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all duration-500 min-w-[110px]
        ${colors.bg} ${colors.border}
        ${active ? `shadow-lg ${colors.glow} scale-105` : 'opacity-50 scale-100'}`}
    >
      <span className={`${colors.text} transition-colors duration-300`}>{node.icon}</span>
      <span className="text-white text-xs font-semibold text-center leading-tight">{node.label}</span>
      <span className="text-slate-500 text-[10px] text-center leading-tight">{node.sublabel}</span>
      {active && (
        <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${colors.border.replace('border-', 'bg-')} animate-ping`} />
      )}
    </div>
  );
}

const TYPE_LABELS: Record<ArrowType, string> = {
  request: 'REQUEST',
  error: '402 ERROR',
  payment: 'PAYMENT',
  success: 'SUCCESS',
  blocked: 'BLOCKED',
};

function ArrowBadge({ arrow }: { arrow: Arrow }) {
  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border animate-fadeIn"
      style={{ borderColor: arrow.color, color: arrow.color, backgroundColor: `${arrow.color}15` }}
    >
      <span
        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
        style={{ backgroundColor: `${arrow.color}30` }}
      >
        {TYPE_LABELS[arrow.type]}
      </span>
      {arrow.from.toUpperCase()} → {arrow.to.toUpperCase()}
      <span className="opacity-70">|</span>
      <span className="opacity-90">{arrow.label}</span>
    </div>
  );
}

export default function FlowVisualization() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [codeVisible, setCodeVisible] = useState(false);

  const current = STEPS[step];

  useEffect(() => {
    setCodeVisible(false);
    const t = setTimeout(() => setCodeVisible(true), 200);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (!playing) return;
    if (step >= STEPS.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setStep(s => s + 1), 2800);
    return () => clearTimeout(t);
  }, [playing, step]);

  const prev = () => { setPlaying(false); setStep(s => Math.max(0, s - 1)); };
  const next = () => { setPlaying(false); setStep(s => Math.min(STEPS.length - 1, s + 1)); };
  const reset = () => { setPlaying(false); setStep(0); };
  const play = () => { if (step >= STEPS.length - 1) setStep(0); setPlaying(true); };

  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-white mb-2">Interactive Flow Walkthrough</h2>
          <p className="text-slate-400">Step through each phase of a PayGate micropayment transaction</p>
        </div>

        {/* Step progress bar */}
        <div className="flex gap-1.5 mb-8 justify-center">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => { setPlaying(false); setStep(i); }}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer
                ${i === step ? 'w-8 bg-cyan-400' : i < step ? 'w-4 bg-cyan-700' : 'w-4 bg-slate-700'}`}
              title={s.title}
            />
          ))}
        </div>

        {/* Main card */}
        <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
          {/* Step header */}
          <div className="bg-slate-800/50 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-cyan-400 text-xs font-mono bg-cyan-400/10 border border-cyan-400/20 px-2 py-0.5 rounded">
                  STEP {step + 1}/{STEPS.length}
                </span>
                <h3 className="text-white font-bold text-lg">{current.title}</h3>
              </div>
              <p className="text-slate-400 text-sm mt-0.5">{current.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={reset} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors" title="Reset">
                <RotateCcw size={16} />
              </button>
              <button onClick={play} disabled={playing} className="p-2 rounded-lg text-slate-400 hover:text-green-400 hover:bg-slate-700 transition-colors disabled:opacity-40" title="Auto-play">
                <Play size={16} />
              </button>
              <button onClick={prev} disabled={step === 0} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors disabled:opacity-30">
                <ChevronLeft size={18} />
              </button>
              <button onClick={next} disabled={step === STEPS.length - 1} className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 transition-colors disabled:opacity-30">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="p-6 grid md:grid-cols-2 gap-6">
            {/* Left: nodes + arrows */}
            <div className="space-y-6">
              {/* Nodes grid */}
              <div className="grid grid-cols-3 gap-3">
                {NODES.map(node => (
                  <NodeCard key={node.id} node={node} active={current.active.includes(node.id)} />
                ))}
              </div>

              {/* Active arrows */}
              <div className="space-y-2">
                <p className="text-slate-500 text-xs uppercase tracking-wider font-medium">Active Transmissions</p>
                {current.arrows.map((arrow, i) => (
                  <ArrowBadge key={i} arrow={arrow} />
                ))}
              </div>

              {/* Description */}
              <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
                <p className="text-slate-300 text-sm leading-relaxed">{current.description}</p>
              </div>
            </div>

            {/* Right: code */}
            <div className="flex flex-col">
              <p className="text-slate-500 text-xs uppercase tracking-wider font-medium mb-3">Payload / Code</p>
              <div className="flex-1 bg-[#0d1117] rounded-xl border border-slate-700 overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                  <span className="ml-2 text-slate-500 text-xs font-mono">paygate.log</span>
                </div>
                <pre
                  className={`p-4 text-xs font-mono text-green-300 leading-relaxed whitespace-pre-wrap transition-all duration-300
                    ${codeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                >
                  {current.code}
                </pre>
              </div>

              {/* Step nav dots */}
              <div className="mt-4 grid grid-cols-4 gap-2">
                {STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => { setPlaying(false); setStep(i); }}
                    className={`text-left p-2 rounded-lg border text-xs transition-all duration-200
                      ${i === step
                        ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400'
                        : i < step
                          ? 'border-slate-700 bg-slate-800/40 text-slate-500'
                          : 'border-slate-800 bg-transparent text-slate-600 hover:border-slate-600'
                      }`}
                  >
                    <div className="font-bold mb-0.5">{i + 1}</div>
                    <div className="leading-tight truncate">{s.title}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
