// // import React, { useEffect, useState, useRef } from 'react';
// // import { Play, Terminal as TerminalIcon } from 'lucide-react';

// // export default function DemoRunner() {
// //   const [logs, setLogs] = useState<{ target: string; text: string }[]>([]);
// //   const logsEndRef = useRef<HTMLDivElement>(null);

// //   useEffect(() => {
// //     const eventSource = new EventSource('/api/logs');
// //     eventSource.onmessage = (event) => {
// //       const data = JSON.parse(event.data);
// //       setLogs((prev) => [...prev, data]);
// //     };
// //     return () => eventSource.close();
// //   }, []);

// //   useEffect(() => {
// //     logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
// //   }, [logs]);

// //   const runCommand = async (endpoint: string) => {
// //     await fetch(`/api/${endpoint}`, { method: 'POST' });
// //   };

// //   return (
// //     <section className="py-16 px-4" id="demo">
// //       <div className="max-w-5xl mx-auto">
// //         <div className="text-center mb-10">
// //           <h2 className="text-3xl font-bold text-white mb-2">Live Demo Runner</h2>
// //           <p className="text-slate-400">Launch the backend infrastructure and agent directly from the browser</p>
// //         </div>

// //         <div className="grid md:grid-cols-3 gap-6">
// //           {/* Controls - Left Side */}
// //           <div className="space-y-4">
// //             <button
// //               onClick={() => runCommand('run-dummy')}
// //               className="w-full flex items-center justify-between p-4 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 transition-colors"
// //             >
// //               <div className="flex items-center gap-3">
// //                 <Play size={18} />
// //                 <span className="font-bold">1. Start Dummy API</span>
// //               </div>
// //               <span className="text-xs opacity-70">python3 http.server</span>
// //             </button>

// //             <button
// //               onClick={() => runCommand('run-proxy')}
// //               className="w-full flex items-center justify-between p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition-colors"
// //             >
// //               <div className="flex items-center gap-3">
// //                 <Play size={18} />
// //                 <span className="font-bold">2. Start Rust Proxy</span>
// //               </div>
// //               <span className="text-xs opacity-70">cargo run</span>
// //             </button>

// //             <button
// //               onClick={() => runCommand('run-agent')}
// //               className="w-full flex items-center justify-between p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 transition-colors"
// //             >
// //               <div className="flex items-center gap-3">
// //                 <Play size={18} />
// //                 <span className="font-bold">3. Run AI Agent</span>
// //               </div>
// //               <span className="text-xs opacity-70">node index.js</span>
// //             </button>
// //           </div>

// //           {/* Terminal Output */}
// //           <div className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[400px]">
// //             <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900">
// //               <TerminalIcon size={16} className="text-slate-500" />
// //               <span className="text-xs font-mono text-slate-400">Terminal Output</span>
// //             </div>
// //             <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-1">
// //               {logs.length === 0 && (
// //                 <div className="text-slate-600 italic">Waiting for processes to start...</div>
// //               )}
// //               {logs.map((log, i) => {
// //                 let color = 'text-slate-300';
// //                 if (log.target === 'dummy') color = 'text-sky-300';
// //                 if (log.target === 'proxy') color = 'text-amber-300';
// //                 if (log.target === 'agent') color = 'text-cyan-300';

// //                 return (
// //                   <div key={i} className="flex items-start gap-3">
// //                     <span className={`shrink-0 opacity-50 w-14 ${color}`}>[{log.target}]</span>
// //                     <span className={`whitespace-pre-wrap ${color}`}>{log.text}</span>
// //                   </div>
// //                 );
// //               })}
// //               <div ref={logsEndRef} />
// //             </div>
// //           </div>
// //         </div>
// //       </div>
// //     </section>
// //   );
// // }

// import React, { useEffect, useState, useRef, useCallback } from 'react';

// // ── Types ──────────────────────────────────────────────────────────────────────
// type LogEntry = { target: 'proxy' | 'dummy' | 'agent' | 'system'; text: string; ts: number };
// type DataMode = 'dummy' | 'custom';
// type ProxyStatus = 'idle' | 'starting' | 'live' | 'error';
// type AgentStatus = 'idle' | 'starting' | 'running' | 'done';
// type ActiveTab = 'dashboard' | 'terminal';

// interface Transaction {
//   id: string;
//   amount: number;
//   currency: string;
//   merchant: string;
//   network: string;
//   block: string;
//   fee: number;
//   status: 'pending' | 'confirmed' | 'settled';
//   timestamp: string;
// }

// interface Settlement {
//   usdcAmount: number;
//   fiatAmount: number;
//   fiatCurrency: string;
//   bank: string;
//   accountLast4: string;
//   rate: number;
//   settledAt: string;
// }

// interface ApiFormData {
//   endpoint: string;
//   apiKey: string;
//   amount: string;
//   merchant: string;
//   currency: string;
//   network: string;
// }

// // ── Dummy data ─────────────────────────────────────────────────────────────────
// const DUMMY_TX: Transaction = {
//   id: 'tx_9f3a2c7d1e4b8a06',
//   amount: 42.5,
//   currency: 'USDC',
//   merchant: 'Acme Digital Store',
//   network: 'Base Mainnet',
//   block: '0x1a2b3c…9f0e',
//   fee: 0.001,
//   status: 'confirmed',
//   timestamp: new Date().toISOString(),
// };

// const DUMMY_SETTLEMENT: Settlement = {
//   usdcAmount: 42.5,
//   fiatAmount: 42.49,
//   fiatCurrency: 'USD',
//   bank: 'Chase Bank',
//   accountLast4: '7291',
//   rate: 0.9998,
//   settledAt: new Date().toISOString(),
// };

// const DUMMY_API: ApiFormData = {
//   endpoint: 'https://api.example.com/pay',
//   apiKey: 'sk_test_••••••••••••••••',
//   amount: '42.50',
//   merchant: 'Acme Digital Store',
//   currency: 'USDC',
//   network: 'Base Mainnet',
// };

// // ── Log sequences ──────────────────────────────────────────────────────────────
// const PROXY_LOGS = [
//   { target: 'proxy' as const, text: 'Starting PayGate x402 Proxy…' },
//   { target: 'proxy' as const, text: 'Loading configuration from paygate.toml' },
//   { target: 'proxy' as const, text: 'Initialising USDC settlement module' },
//   { target: 'proxy' as const, text: 'Connecting to Base Mainnet RPC endpoint' },
//   { target: 'proxy' as const, text: '🚀 PayGate is actively listening on 0.0.0.0:8080' },
//   { target: 'proxy' as const, text: 'Accepting x402 payment-required headers' },
// ];

// const AGENT_LOGS = [
//   { target: 'agent' as const, text: 'Booting AI agent runtime…' },
//   { target: 'agent' as const, text: 'Connecting to proxy at localhost:8080' },
//   { target: 'agent' as const, text: 'Handshake complete — protocol x402 v1.2' },
//   { target: 'agent' as const, text: 'Initiating payment flow for Acme Digital Store' },
//   { target: 'agent' as const, text: 'Broadcasting USDC transfer on Base…' },
//   { target: 'agent' as const, text: '✅ Transaction confirmed: tx_9f3a2c7d1e4b8a06' },
// ];

// const DUMMY_LOGS = [
//   { target: 'dummy' as const, text: 'Starting dummy API server on :3001' },
//   { target: 'dummy' as const, text: 'Mock merchant endpoint /api/pay registered' },
//   { target: 'dummy' as const, text: 'Dodo integration module loaded' },
//   { target: 'dummy' as const, text: 'Received settlement: 42.5 USDC → $42.49 USD' },
//   { target: 'dummy' as const, text: 'Initiating ACH transfer to Chase Bank ••7291' },
//   { target: 'dummy' as const, text: '💰 Fiat deposited to bank account ABC' },
// ];

// // ── Flow steps for visual diagram ──────────────────────────────────────────────
// const FLOW_STEPS = [
//   { id: 0, icon: '🤖', label: 'AI Agent', sublabel: 'NY Client', color: '#0ea5e9' },
//   { id: 1, icon: '🛡️', label: 'PayGate Proxy', sublabel: 'x402 Intercept', color: '#f59e0b' },
//   { id: 2, icon: '⛓️', label: 'Base Network', sublabel: 'On-chain TX', color: '#8b5cf6' },
//   { id: 3, icon: '💱', label: 'Dodo Settlement', sublabel: 'USDC → Fiat', color: '#10b981' },
//   { id: 4, icon: '🏦', label: 'Bank', sublabel: 'Fiat deposited', color: '#06b6d4' },
// ];

// // ── Helpers ────────────────────────────────────────────────────────────────────
// function fmt(n: number, dec = 2) { return n.toFixed(dec); }
// function fmtTime(iso: string) {
//   const d = new Date(iso);
//   return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
// }
// function shortId(id: string) { return id.slice(0, 18) + '…'; }

// // ── CSS ────────────────────────────────────────────────────────────────────────
// const CSS = `
//   @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=DM+Sans:wght@400;500;600&display=swap');

//   .dr-root * { box-sizing: border-box; margin: 0; padding: 0; }
//   .dr-root { font-family: 'DM Sans', sans-serif; }

//   .dr-pulse { animation: dr-pulse 2s ease-in-out infinite; }
//   @keyframes dr-pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

//   .dr-spin { animation: dr-spin 1s linear infinite; }
//   @keyframes dr-spin { to{transform:rotate(360deg)} }

//   .dr-fadein { animation: dr-fadein 0.4s ease forwards; }
//   @keyframes dr-fadein { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }

//   .dr-flow-dot { animation: dr-flow 1.4s ease-in-out infinite; }
//   @keyframes dr-flow { 0%{opacity:0;transform:translateX(-8px)} 50%{opacity:1} 100%{opacity:0;transform:translateX(8px)} }

//   .dr-node-active { animation: dr-nodepulse 1.6s ease-in-out infinite; }
//   @keyframes dr-nodepulse {
//     0%,100%{box-shadow: 0 0 0 0px rgba(99,102,241,0.3)}
//     50%{box-shadow: 0 0 0 8px rgba(99,102,241,0)}
//   }

//   .dr-receipt-in { animation: dr-slidein 0.5s cubic-bezier(0.16,1,0.3,1) forwards; }
//   @keyframes dr-slidein { from{opacity:0;transform:translateY(20px) scale(0.97)} to{opacity:1;transform:translateY(0) scale(1)} }

//   .dr-step-btn:hover { opacity: 0.85; transform: translateY(-1px); }
//   .dr-step-btn { transition: all 0.2s; }
//   .dr-step-btn:active { transform: scale(0.97); }
//   .dr-step-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

//   .dr-tab { transition: all 0.2s; cursor: pointer; }
//   .dr-tab:hover { background: var(--color-background-secondary); }

//   .dr-log-line { animation: dr-fadein 0.3s ease forwards; }

//   ::-webkit-scrollbar { width: 4px; height: 4px; }
//   ::-webkit-scrollbar-track { background: transparent; }
//   ::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.3); border-radius: 2px; }
// `;

// // ── Sub-components ─────────────────────────────────────────────────────────────

// function StatusDot({ status }: { status: ProxyStatus }) {
//   const colors = { idle: '#6b7280', starting: '#f59e0b', live: '#10b981', error: '#ef4444' };
//   const labels = { idle: 'Proxy idle', starting: 'Starting…', live: 'Live on :8080', error: 'Error' };
//   return (
//     <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
//       <span style={{
//         width: 8, height: 8, borderRadius: '50%', display: 'inline-block',
//         background: colors[status],
//         boxShadow: status === 'live' ? `0 0 0 3px ${colors[status]}30` : 'none',
//         ...(status === 'starting' ? {} : {}),
//       }} className={status === 'starting' ? 'dr-pulse' : ''} />
//       <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>{labels[status]}</span>
//     </div>
//   );
// }

// function FlowDiagram({ proxyStatus, agentStatus, hasTx, hasSettlement }: {
//   proxyStatus: ProxyStatus; agentStatus: AgentStatus; hasTx: boolean; hasSettlement: boolean;
// }) {
//   const activeNodes = new Set<number>();
//   if (proxyStatus === 'live' || proxyStatus === 'starting') activeNodes.add(1);
//   if (agentStatus === 'starting' || agentStatus === 'running' || agentStatus === 'done') activeNodes.add(0);
//   if (agentStatus === 'running' || agentStatus === 'done') activeNodes.add(2);
//   if (hasTx) activeNodes.add(2);
//   if (hasSettlement) { activeNodes.add(3); activeNodes.add(4); }

//   const activeEdges = new Set<number>();
//   if (proxyStatus !== 'idle') activeEdges.add(0);
//   if (agentStatus === 'running' || agentStatus === 'done') activeEdges.add(1);
//   if (hasTx) activeEdges.add(2);
//   if (hasSettlement) activeEdges.add(3);

//   return (
//     <div style={{ padding: '20px 0 8px', overflowX: 'auto' }}>
//       <div style={{ display: 'flex', alignItems: 'center', minWidth: 560, gap: 0 }}>
//         {FLOW_STEPS.map((node, i) => (
//           <React.Fragment key={node.id}>
//             {/* Node */}
//             <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: '0 0 auto', width: 100 }}>
//               <div style={{
//                 width: 52, height: 52, borderRadius: '50%',
//                 background: activeNodes.has(i) ? `${node.color}18` : 'var(--color-background-secondary)',
//                 border: `2px solid ${activeNodes.has(i) ? node.color : 'var(--color-border-tertiary)'}`,
//                 display: 'flex', alignItems: 'center', justifyContent: 'center',
//                 fontSize: 22, transition: 'all 0.4s',
//               }} className={activeNodes.has(i) ? 'dr-node-active' : ''}>
//                 {node.icon}
//               </div>
//               <div style={{ textAlign: 'center' }}>
//                 <div style={{ fontSize: 11, fontWeight: 600, color: activeNodes.has(i) ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)', transition: 'color 0.3s' }}>{node.label}</div>
//                 <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginTop: 1 }}>{node.sublabel}</div>
//               </div>
//             </div>
//             {/* Edge */}
//             {i < FLOW_STEPS.length - 1 && (
//               <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: 52, marginBottom: 28 }}>
//                 <div style={{
//                   width: '100%', height: 2,
//                   background: activeEdges.has(i) ? FLOW_STEPS[i].color : 'var(--color-border-tertiary)',
//                   transition: 'background 0.5s',
//                   borderRadius: 1,
//                 }} />
//                 {activeEdges.has(i) && (
//                   <div style={{
//                     position: 'absolute', width: 8, height: 8, borderRadius: '50%',
//                     background: FLOW_STEPS[i].color,
//                   }} className="dr-flow-dot" />
//                 )}
//                 <div style={{
//                   position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)',
//                   width: 0, height: 0,
//                   borderTop: '5px solid transparent', borderBottom: '5px solid transparent',
//                   borderLeft: `6px solid ${activeEdges.has(i) ? FLOW_STEPS[i].color : 'var(--color-border-tertiary)'}`,
//                   transition: 'border-left-color 0.5s',
//                 }} />
//               </div>
//             )}
//           </React.Fragment>
//         ))}
//       </div>
//     </div>
//   );
// }

// function ReceiptCard({ tx }: { tx: Transaction }) {
//   return (
//     <div className="dr-receipt-in" style={{
//       background: '#ffffff',
//       border: '1px solid #e5e7eb',
//       borderRadius: 16,
//       padding: '20px 24px',
//       width: 280,
//       boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
//       fontFamily: "'DM Sans', sans-serif",
//     }}>
//       {/* Header */}
//       <div style={{ textAlign: 'center', marginBottom: 16 }}>
//         <div style={{ fontSize: 10, color: '#9ca3af', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>PayGate Receipt</div>
//         <div style={{ fontSize: 28, fontWeight: 600, color: '#111827', letterSpacing: -0.5 }}>
//           {fmt(tx.amount)} <span style={{ fontSize: 15, color: '#6b7280', fontWeight: 400 }}>{tx.currency}</span>
//         </div>
//         <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 8, background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20, border: '1px solid #a7f3d0' }}>
//           ✓ {tx.status.toUpperCase()}
//         </div>
//       </div>

//       {/* Divider dashed */}
//       <div style={{ borderTop: '1.5px dashed #e5e7eb', margin: '12px 0' }} />

//       {/* Fields */}
//       <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
//         {[
//           ['Merchant', tx.merchant],
//           ['Tx ID', shortId(tx.id)],
//           ['Network', tx.network],
//           ['Block', tx.block],
//           ['Fee', `${tx.fee} USDC`],
//           ['Time', fmtTime(tx.timestamp)],
//         ].map(([label, value]) => (
//           <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
//             <span style={{ fontSize: 12, color: '#9ca3af', flexShrink: 0 }}>{label}</span>
//             <span style={{ fontSize: 12, color: '#111827', fontWeight: 500, textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
//           </div>
//         ))}
//       </div>

//       <div style={{ borderTop: '1.5px dashed #e5e7eb', margin: '12px 0' }} />
//       <div style={{ textAlign: 'center', fontSize: 10, color: '#d1d5db' }}>Powered by x402 · PayGate v1.2</div>
//     </div>
//   );
// }

// function SettlementCard({ s }: { s: Settlement }) {
//   return (
//     <div className="dr-receipt-in" style={{
//       background: '#ffffff',
//       border: '1px solid #e5e7eb',
//       borderRadius: 16,
//       padding: '20px 24px',
//       width: 280,
//       boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
//       fontFamily: "'DM Sans', sans-serif",
//     }}>
//       {/* Header */}
//       <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
//         <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>💰</div>
//         <div>
//           <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Dodo Settlement</div>
//           <div style={{ fontSize: 11, color: '#9ca3af' }}>USDC → Fiat conversion</div>
//         </div>
//       </div>

//       {/* Conversion banner */}
//       <div style={{ background: '#f9fafb', border: '1px solid #f3f4f6', borderRadius: 12, padding: '12px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//         <div style={{ textAlign: 'center' }}>
//           <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>You sent</div>
//           <div style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>{fmt(s.usdcAmount)} USDC</div>
//         </div>
//         <div style={{ fontSize: 20, color: '#10b981', fontWeight: 700 }}>→</div>
//         <div style={{ textAlign: 'center' }}>
//           <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>Deposited</div>
//           <div style={{ fontSize: 18, fontWeight: 600, color: '#059669' }}>${fmt(s.fiatAmount)} {s.fiatCurrency}</div>
//         </div>
//       </div>

//       {/* Details */}
//       <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
//         {[
//           ['Destination', `${s.bank} ••${s.accountLast4}`],
//           ['Exchange rate', `1 USDC = $${s.rate}`],
//           ['Settled at', fmtTime(s.settledAt)],
//         ].map(([label, value]) => (
//           <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 12, color: '#9ca3af' }}>{label}</span>
//             <span style={{ fontSize: 12, color: '#111827', fontWeight: 500 }}>{value}</span>
//           </div>
//         ))}
//       </div>

//       {/* Status */}
//       <div style={{ marginTop: 14, padding: '10px 14px', background: '#ecfdf5', borderRadius: 10, textAlign: 'center', fontSize: 12, fontWeight: 600, color: '#059669', border: '1px solid #a7f3d0' }}>
//         ✓ Funds deposited to bank account
//       </div>
//     </div>
//   );
// }

// function ApiForm({ data, onChange }: { data: ApiFormData; onChange: (d: ApiFormData) => void }) {
//   const field = (label: string, key: keyof ApiFormData, placeholder = '') => (
//     <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
//       <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>{label}</label>
//       <input type={key === 'apiKey' ? 'password' : 'text'} value={data[key]} placeholder={placeholder}
//         onChange={e => onChange({ ...data, [key]: e.target.value })}
//         style={{ width: '100%', boxSizing: 'border-box' }} />
//     </div>
//   );
//   return (
//     <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
//       {field('API Endpoint', 'endpoint', 'https://api.yourserver.com/pay')}
//       {field('API Key', 'apiKey', 'sk_live_…')}
//       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
//         <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
//           <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Amount</label>
//           <input type="number" value={data.amount} onChange={e => onChange({ ...data, amount: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }} />
//         </div>
//         <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
//           <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Currency</label>
//           <select value={data.currency} onChange={e => onChange({ ...data, currency: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }}>
//             <option>USDC</option><option>ETH</option><option>USDT</option>
//           </select>
//         </div>
//       </div>
//       {field('Merchant Name', 'merchant', 'Your Store')}
//       <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
//         <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Network</label>
//         <select value={data.network} onChange={e => onChange({ ...data, network: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }}>
//           <option>Base Mainnet</option><option>Ethereum Mainnet</option><option>Base Sepolia (testnet)</option>
//         </select>
//       </div>
//     </div>
//   );
// }

// function Terminal({ logs }: { logs: LogEntry[] }) {
//   const containerRef = useRef<HTMLDivElement>(null);
//   useEffect(() => {
//     if (containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
//   }, [logs]);

//   const colorMap = { proxy: '#f59e0b', dummy: '#38bdf8', agent: '#34d399', system: '#a78bfa' };
//   const bgMap = { proxy: '#78350f20', dummy: '#0c4a6e20', agent: '#064e3b20', system: '#4c1d9520' };

//   return (
//     <div style={{ background: '#0d1117', borderRadius: 12, overflow: 'hidden', border: '1px solid #1f2937' }}>
//       {/* Terminal bar */}
//       <div style={{ background: '#161b22', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #1f2937' }}>
//         <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', opacity: 0.8 }} />
//         <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b', opacity: 0.8 }} />
//         <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', opacity: 0.8 }} />
//         <span style={{ marginLeft: 8, fontSize: 11, color: '#4b5563', fontFamily: "'IBM Plex Mono', monospace" }}>paygate.log — live output</span>
//         <span style={{ marginLeft: 'auto', fontSize: 10, color: '#374151', fontFamily: "'IBM Plex Mono', monospace" }}>{logs.length} lines</span>
//       </div>
//       {/* Log area */}
//       <div ref={containerRef} style={{ height: 380, overflowY: 'auto', padding: '16px', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 1 }}>
//         {logs.length === 0 && (
//           <div style={{ color: '#374151', fontStyle: 'italic', padding: '40px 0', textAlign: 'center' }}>
//             <span style={{ fontSize: 20, display: 'block', marginBottom: 8 }}>▶</span>
//             Start the proxy to see live output here
//           </div>
//         )}
//         {logs.map((log, i) => (
//           <div key={i} className="dr-log-line" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '2px 8px', borderRadius: 4, background: bgMap[log.target] }}>
//             <span style={{ color: colorMap[log.target], width: 48, flexShrink: 0, fontSize: 10, paddingTop: 1, opacity: 0.9 }}>[{log.target}]</span>
//             <span style={{ color: colorMap[log.target], flex: 1, whiteSpace: 'pre-wrap' }}>{log.text}</span>
//             <span style={{ color: '#374151', fontSize: 10, flexShrink: 0 }}>{new Date(log.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
//           </div>
//         ))}
//       </div>
//       {/* Legend */}
//       <div style={{ background: '#161b22', padding: '8px 16px', borderTop: '1px solid #1f2937', display: 'flex', gap: 16 }}>
//         {(['proxy', 'agent', 'dummy', 'system'] as const).map(t => (
//           <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
//             <span style={{ width: 6, height: 6, borderRadius: '50%', background: { proxy: '#f59e0b', agent: '#34d399', dummy: '#38bdf8', system: '#a78bfa' }[t] }} />
//             <span style={{ fontSize: 10, color: '#4b5563', fontFamily: "'IBM Plex Mono', monospace" }}>{t}</span>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }

// // ── Step config ────────────────────────────────────────────────────────────────
// function StepNumber({ n, done, active }: { n: number; done: boolean; active: boolean }) {
//   return (
//     <div style={{
//       width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center',
//       justifyContent: 'center', fontSize: 13, fontWeight: 600, flexShrink: 0,
//       background: done ? '#ecfdf5' : active ? '#eff6ff' : 'var(--color-background-secondary)',
//       color: done ? '#059669' : active ? '#2563eb' : 'var(--color-text-tertiary)',
//       border: `1.5px solid ${done ? '#a7f3d0' : active ? '#bfdbfe' : 'var(--color-border-tertiary)'}`,
//       transition: 'all 0.3s',
//       fontSize: 14,
//     }}>
//       {done ? '✓' : n}
//     </div>
//   );
// }

// // ── Main Component ─────────────────────────────────────────────────────────────
// export default function DemoRunner() {
//   const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
//   const [proxyStatus, setProxyStatus] = useState<ProxyStatus>('idle');
//   const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
//   const [dataMode, setDataMode] = useState<DataMode>('dummy');
//   const [apiForm, setApiForm] = useState<ApiFormData>(DUMMY_API);
//   const [logs, setLogs] = useState<LogEntry[]>([]);
//   const [tx, setTx] = useState<Transaction | null>(null);
//   const [settlement, setSettlement] = useState<Settlement | null>(null);
//   const [dummyRunning, setDummyRunning] = useState(false);
//   const [newLogCount, setNewLogCount] = useState(0);

//   const addLog = useCallback((entry: Omit<LogEntry, 'ts'>) => {
//     setLogs(prev => [...prev, { ...entry, ts: Date.now() }]);
//     if (activeTab !== 'terminal') setNewLogCount(n => n + 1);
//   }, [activeTab]);

//   const runSequence = (entries: Omit<LogEntry, 'ts'>[], delayMs = 700) => {
//     entries.forEach((e, i) => setTimeout(() => addLog(e), i * delayMs));
//     return entries.length * delayMs;
//   };

//   const handleRunProxy = () => {
//     if (proxyStatus !== 'idle') return;
//     setProxyStatus('starting');
//     const dur = runSequence(PROXY_LOGS, 600);
//     setTimeout(() => setProxyStatus('live'), dur);
//   };

//   const handleRunAgent = () => {
//     if (agentStatus !== 'idle' || proxyStatus !== 'live') return;
//     setAgentStatus('starting');
//     if (dataMode === 'dummy' && !dummyRunning) {
//       setDummyRunning(true);
//       runSequence(DUMMY_LOGS.slice(0, 3), 500);
//     }
//     setTimeout(() => {
//       setAgentStatus('running');
//       const dur = runSequence(AGENT_LOGS, 650);
//       setTimeout(() => {
//         setAgentStatus('done');
//         setTx(DUMMY_TX);
//         setTimeout(() => setSettlement(DUMMY_SETTLEMENT), 2200);
//       }, dur);
//     }, 800);
//   };

//   const handleRunAPI = async () => {
//     addLog({ target: 'agent', text: `Calling ${apiForm.endpoint}…` });
//     try {
//       const res = await fetch('/api/run-agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(apiForm) });
//       if (res.ok) addLog({ target: 'agent', text: '✅ API call successful' });
//     } catch {
//       addLog({ target: 'agent', text: 'Using simulated response (no backend connected)' });
//       setTimeout(() => { setTx(DUMMY_TX); setTimeout(() => setSettlement(DUMMY_SETTLEMENT), 2000); }, 1500);
//     }
//   };

//   const handleReset = () => {
//     setProxyStatus('idle'); setAgentStatus('idle');
//     setLogs([]); setTx(null); setSettlement(null);
//     setDummyRunning(false); setDataMode('dummy'); setNewLogCount(0);
//   };

//   const handleTabSwitch = (t: ActiveTab) => {
//     setActiveTab(t);
//     if (t === 'terminal') setNewLogCount(0);
//   };

//   const step1Done = proxyStatus === 'live';
//   const step2Done = agentStatus === 'done';
//   const step2Active = proxyStatus === 'live' && agentStatus !== 'done';
//   const step3Active = agentStatus === 'done';

//   return (
//     <div className="dr-root" style={{ maxWidth: 860, margin: '0 auto', padding: '24px 0' }}>
//       <style>{CSS}</style>

//       {/* ── Header ── */}
//       <div style={{ marginBottom: 24 }}>
//         <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//             <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
//             <div>
//               <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--color-text-primary)', letterSpacing: -0.3 }}>PayGate Demo</h2>
//               <div style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>AI-native micropayments via x402 protocol</div>
//             </div>
//           </div>
//           <StatusDot status={proxyStatus} />
//         </div>
//       </div>

//       {/* ── Tabs ── */}
//       <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--color-background-secondary)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
//         {([['dashboard', '📊 Dashboard'], ['terminal', '⌨ Terminal']] as const).map(([id, label]) => (
//           <button key={id} className="dr-tab" onClick={() => handleTabSwitch(id)}
//             style={{
//               padding: '7px 18px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500,
//               background: activeTab === id ? 'var(--color-background-primary)' : 'transparent',
//               color: activeTab === id ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
//               boxShadow: activeTab === id ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
//               display: 'flex', alignItems: 'center', gap: 6, position: 'relative',
//             }}>
//             {label}
//             {id === 'terminal' && newLogCount > 0 && (
//               <span style={{
//                 background: '#3b82f6', color: 'white', fontSize: 10, fontWeight: 700,
//                 padding: '1px 5px', borderRadius: 8, minWidth: 18, textAlign: 'center',
//               }}>{newLogCount}</span>
//             )}
//           </button>
//         ))}
//       </div>

//       {/* ══════════ DASHBOARD TAB ══════════ */}
//       {activeTab === 'dashboard' && (
//         <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

//           {/* Flow diagram */}
//           <div style={{
//             background: 'var(--color-background-primary)',
//             border: '0.5px solid var(--color-border-tertiary)',
//             borderRadius: 14, padding: '16px 20px',
//           }}>
//             <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }}>Payment flow</div>
//             <FlowDiagram proxyStatus={proxyStatus} agentStatus={agentStatus} hasTx={!!tx} hasSettlement={!!settlement} />
//           </div>

//           {/* Steps */}
//           <div style={{
//             background: 'var(--color-background-primary)',
//             border: '0.5px solid var(--color-border-tertiary)',
//             borderRadius: 14, padding: '20px 24px',
//             display: 'flex', flexDirection: 'column', gap: 0,
//           }}>

//             {/* Step 1 */}
//             <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingBottom: 20 }}>
//               <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, flexShrink: 0 }}>
//                 <StepNumber n={1} done={step1Done} active={proxyStatus !== 'idle'} />
//                 <div style={{ width: 1.5, flex: 1, background: step1Done ? '#a7f3d0' : 'var(--color-border-tertiary)', minHeight: 32, marginTop: 4 }} />
//               </div>
//               <div style={{ flex: 1, paddingTop: 4 }}>
//                 <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Launch the proxy</div>
//                 <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
//                   Starts the PayGate x402 proxy on port 8080. It intercepts HTTP requests and issues 402 payment invoices before any money changes hands.
//                 </div>
//                 <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
//                   <button className="dr-step-btn" onClick={handleRunProxy} disabled={proxyStatus !== 'idle'}
//                     style={{
//                       padding: '8px 20px', borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 600,
//                       background: proxyStatus !== 'idle' ? 'var(--color-background-secondary)' : 'linear-gradient(135deg, #3b82f6, #2563eb)',
//                       color: proxyStatus !== 'idle' ? 'var(--color-text-tertiary)' : 'white',
//                       cursor: proxyStatus !== 'idle' ? 'not-allowed' : 'pointer',
//                     }}>
//                     {proxyStatus === 'idle' ? '▶ Start proxy' : proxyStatus === 'starting' ? '⏳ Starting…' : '✓ Running'}
//                   </button>
//                   {proxyStatus === 'live' && (
//                     <span className="dr-fadein" style={{ fontSize: 12, color: '#059669', fontWeight: 500, background: '#ecfdf5', padding: '4px 10px', borderRadius: 20, border: '1px solid #a7f3d0' }}>
//                       ● Listening on :8080
//                     </span>
//                   )}
//                 </div>
//               </div>
//             </div>

//             {/* Step 2 */}
//             <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingBottom: 20, opacity: proxyStatus !== 'live' ? 0.4 : 1, transition: 'opacity 0.3s', pointerEvents: proxyStatus !== 'live' ? 'none' : 'auto' }}>
//               <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, flexShrink: 0 }}>
//                 <StepNumber n={2} done={step2Done} active={step2Active} />
//                 <div style={{ width: 1.5, flex: 1, background: step2Done ? '#a7f3d0' : 'var(--color-border-tertiary)', minHeight: 32, marginTop: 4 }} />
//               </div>
//               <div style={{ flex: 1, paddingTop: 4 }}>
//                 <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Run the AI agent</div>
//                 <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
//                   The agent hits the proxy, receives a 402 invoice, signs a USDC transfer on-chain, then retries with proof. All automatic — no human needed.
//                 </div>
//                 <button className="dr-step-btn" onClick={handleRunAgent} disabled={agentStatus !== 'idle' || proxyStatus !== 'live'}
//                   style={{
//                     padding: '8px 20px', borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 600,
//                     background: agentStatus !== 'idle' ? 'var(--color-background-secondary)' : 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
//                     color: agentStatus !== 'idle' ? 'var(--color-text-tertiary)' : 'white',
//                     cursor: agentStatus !== 'idle' ? 'not-allowed' : 'pointer',
//                   }}>
//                   {agentStatus === 'idle' && '▶ Run agent'}
//                   {agentStatus === 'starting' && '⏳ Starting…'}
//                   {agentStatus === 'running' && <span>⛓ Broadcasting…</span>}
//                   {agentStatus === 'done' && '✓ Done'}
//                 </button>
//               </div>
//             </div>

//             {/* Step 3 */}
//             <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', opacity: agentStatus === 'idle' || agentStatus === 'starting' ? 0.4 : 1, transition: 'opacity 0.3s', pointerEvents: agentStatus === 'idle' || agentStatus === 'starting' ? 'none' : 'auto' }}>
//               <div style={{ flexShrink: 0 }}>
//                 <StepNumber n={3} done={!!settlement} active={step3Active} />
//               </div>
//               <div style={{ flex: 1, paddingTop: 4 }}>
//                 <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Configure API data</div>
//                 <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
//                   Use realistic dummy data instantly, or wire up your own API endpoint for a live payment flow.
//                 </div>

//                 {/* Mode toggle */}
//                 <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
//                   {(['dummy', 'custom'] as const).map(mode => (
//                     <button key={mode} onClick={() => setDataMode(mode)}
//                       style={{
//                         padding: '6px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1.5px solid',
//                         background: dataMode === mode ? '#eff6ff' : 'transparent',
//                         color: dataMode === mode ? '#2563eb' : 'var(--color-text-secondary)',
//                         borderColor: dataMode === mode ? '#bfdbfe' : 'var(--color-border-tertiary)',
//                         transition: 'all 0.2s',
//                       }}>
//                       {mode === 'dummy' ? '🧪 Dummy data' : '🔗 My API'}
//                     </button>
//                   ))}
//                 </div>

//                 {dataMode === 'dummy' ? (
//                   <div style={{ background: 'var(--color-background-secondary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 10, padding: '12px 14px' }}>
//                     <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>Prefilled demo values</div>
//                     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 20px' }}>
//                       {[
//                         ['Merchant', 'Acme Digital Store'],
//                         ['Amount', '42.50 USDC'],
//                         ['Network', 'Base Mainnet'],
//                         ['API', 'localhost:3001/api/pay'],
//                         ['Settlement', 'Chase Bank ••7291'],
//                         ['Fiat out', '$42.49 USD'],
//                       ].map(([k, v]) => (
//                         <div key={k} style={{ display: 'flex', gap: 6 }}>
//                           <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>{k}:</span>
//                           <span style={{ fontSize: 12, color: 'var(--color-text-primary)', fontWeight: 500 }}>{v}</span>
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 ) : (
//                   <div>
//                     <ApiForm data={apiForm} onChange={setApiForm} />
//                     <button className="dr-step-btn" onClick={handleRunAPI}
//                       style={{ marginTop: 12, padding: '8px 20px', borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 600, background: 'linear-gradient(135deg,#10b981,#059669)', color: 'white', cursor: 'pointer' }}>
//                       ▶ Send API call
//                     </button>
//                   </div>
//                 )}
//               </div>
//             </div>
//           </div>

//           {/* ── Receipts / Live dashboard ── */}
//           {(tx || settlement) && (
//             <div className="dr-fadein">
//               <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 }}>Live payment dashboard</div>
//               <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
//                 {tx && (
//                   <div>
//                     <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>Transaction receipt</div>
//                     <ReceiptCard tx={tx} />
//                   </div>
//                 )}
//                 {settlement && (
//                   <div>
//                     <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>Dodo settlement</div>
//                     <SettlementCard s={settlement} />
//                   </div>
//                 )}

//                 {/* Summary metric cards */}
//                 {settlement && (
//                   <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 160 }} className="dr-fadein">
//                     {[
//                       { label: 'Total paid', value: `${fmt(DUMMY_TX.amount)} USDC`, color: '#3b82f6', bg: '#eff6ff' },
//                       { label: 'Fiat received', value: `$${fmt(DUMMY_SETTLEMENT.fiatAmount)}`, color: '#059669', bg: '#ecfdf5' },
//                       { label: 'Network fee', value: `${DUMMY_TX.fee} USDC`, color: '#9333ea', bg: '#faf5ff' },
//                       { label: 'Exchange rate', value: `${DUMMY_SETTLEMENT.rate}`, color: '#d97706', bg: '#fffbeb' },
//                     ].map(card => (
//                       <div key={card.label} style={{ background: card.bg, borderRadius: 10, padding: '12px 14px', border: `1px solid ${card.color}20` }}>
//                         <div style={{ fontSize: 11, color: card.color, opacity: 0.7, marginBottom: 3 }}>{card.label}</div>
//                         <div style={{ fontSize: 18, fontWeight: 700, color: card.color }}>{card.value}</div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>
//           )}

//           {/* Reset */}
//           {(proxyStatus !== 'idle' || logs.length > 0) && (
//             <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
//               <button className="dr-step-btn" onClick={handleReset}
//                 style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: '0.5px solid var(--color-border-secondary)', background: 'transparent', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
//                 ↺ Reset demo
//               </button>
//             </div>
//           )}
//         </div>
//       )}

//       {/* ══════════ TERMINAL TAB ══════════ */}
//       {activeTab === 'terminal' && (
//         <div className="dr-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
//           <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
//             Live process output from the proxy, agent, and settlement modules. Switch to Dashboard to run steps.
//           </div>
//           <Terminal logs={logs} />
//           {logs.length > 0 && (
//             <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
//               <button className="dr-step-btn" onClick={() => setLogs([])}
//                 style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: '0.5px solid var(--color-border-secondary)', background: 'transparent', color: 'var(--color-text-secondary)' }}>
//                 Clear logs
//               </button>
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }




'use client';

// ─────────────────────────────────────────────────────────────────────────────
// DemoRunner.tsx  — PayGate x402 Live Demo
//
// Architecture:
//   • "Run Agent" POSTs to /api/run-agent → spawns `node index.js` in ../agent
//     and streams stdout/stderr back as Server-Sent Events
//   • Terminal tab renders every SSE line in real-time
//   • useSolanaBalance() polls Devnet every 4 s; balance increase → flow
//     diagram advances to Dodo + Bank nodes automatically
//   • "Send API call" only enables when all required form fields are filled
// ─────────────────────────────────────────────────────────────────────────────

import React, {
  useEffect, useState, useRef, useCallback, useMemo,
} from 'react';
import { useSolanaBalance } from '../hooks/useSolanaBalance';

// ── Types ─────────────────────────────────────────────────────────────────────
type LogTarget = 'agent' | 'agent_err' | 'system' | 'proxy' | 'dummy';
type LogEntry = { target: LogTarget; text: string; ts: number };
type DataMode = 'dummy' | 'custom';
type AgentStatus = 'idle' | 'starting' | 'running' | 'done' | 'error';
type ActiveTab = 'dashboard' | 'terminal';
type SvcStatus = 'unknown' | 'live' | 'unreachable';

interface ApiFormData {
  endpoint: string;
  apiKey: string;
  amount: string;
  merchant: string;
  currency: string;
  network: string;
}

// ── Config ────────────────────────────────────────────────────────────────────
// Add to frontend/.env.local:
//   VITE_AGENT_WALLET=<base58 Solana pubkey>
//const AGENT_WALLET = (import.meta as any).env?.VITE_AGENT_WALLET || (import.meta as any).env?.NEXT_PUBLIC_AGENT_WALLET || '';
const AGENT_WALLET = (import.meta as any).env?.VITE_AGENT_WALLET || (import.meta as any).env?.NEXT_PUBLIC_AGENT_WALLET || '';
const DEFAULT_FORM: ApiFormData = {
  endpoint: 'http://localhost:8080/v1/data',
  apiKey: '',
  amount: '0.001',
  merchant: '',
  currency: 'USDC',
  network: 'Solana Devnet',
};

// ── Flow nodes ────────────────────────────────────────────────────────────────
const FLOW_NODES = [
  { id: 'agent', icon: '🤖', label: 'AI Agent', sub: 'NY Client', color: '#3b82f6' },
  { id: 'proxy', icon: '🛡️', label: 'PayGate Proxy', sub: 'x402 · :8080', color: '#f59e0b' },
  { id: 'chain', icon: '⛓️', label: 'Solana Devnet', sub: 'On-chain USDC', color: '#8b5cf6' },
  { id: 'dodo', icon: '💱', label: 'Dodo Settlement', sub: 'USDC → Fiat', color: '#10b981' },
  { id: 'bank', icon: '🏦', label: 'Bank', sub: 'Fiat deposited', color: '#06b6d4' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const allFilled = (f: ApiFormData) =>
  !!(f.endpoint && f.amount && f.merchant && f.currency && f.network);

// ── CSS ───────────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=DM+Sans:wght@400;500;600&display=swap');
  .dr-root*{box-sizing:border-box;margin:0;padding:0}
  .dr-root{font-family:'DM Sans',sans-serif}
  .dr-fadein{animation:dr-fi 0.35s ease forwards}
  @keyframes dr-fi{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
  .dr-slidein{animation:dr-si 0.5s cubic-bezier(.16,1,.3,1) forwards}
  @keyframes dr-si{from{opacity:0;transform:translateY(20px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
  .dr-pdot{animation:dr-pd 2s ease-in-out infinite}
  @keyframes dr-pd{0%,100%{opacity:1}50%{opacity:.3}}
  .dr-nglow{animation:dr-ng 1.8s ease-in-out infinite}
  @keyframes dr-ng{0%,100%{box-shadow:0 0 0 0 rgba(99,102,241,.25)}50%{box-shadow:0 0 0 10px rgba(99,102,241,0)}}
  .dr-fdot{animation:dr-fd 1.5s ease-in-out infinite}
  @keyframes dr-fd{0%{opacity:0;transform:translateX(-6px)}50%{opacity:1}100%{opacity:0;transform:translateX(8px)}}
  .dr-logline{animation:dr-fi .2s ease forwards}
  .dr-btn{transition:all .18s;cursor:pointer}
  .dr-btn:hover:not(:disabled){opacity:.88;transform:translateY(-1px)}
  .dr-btn:active:not(:disabled){transform:scale(.97)}
  .dr-btn:disabled{opacity:.4;cursor:not-allowed;transform:none!important}
  .dr-tab{transition:all .18s;cursor:pointer}
  .dr-tab:hover{background:var(--color-background-secondary)}
  ::-webkit-scrollbar{width:4px;height:4px}
  ::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:rgba(128,128,128,.25);border-radius:2px}
`;

// ── ServicePill ───────────────────────────────────────────────────────────────
function ServicePill({ label, status }: { label: string; status: SvcStatus }) {
  const map = {
    unknown: { dot: '#9ca3af', text: '#9ca3af', bg: 'transparent', border: '#9ca3af40' },
    live: { dot: '#10b981', text: '#059669', bg: '#ecfdf5', border: '#10b98140' },
    unreachable: { dot: '#ef4444', text: '#dc2626', bg: '#fef2f2', border: '#ef444440' },
  };
  const c = map[status];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 20, background: c.bg, border: `1px solid ${c.border}` }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: c.dot, flexShrink: 0 }} className={status === 'live' ? 'dr-pdot' : ''} />
      <span style={{ fontSize: 11, fontWeight: 600, color: c.text }}>{label}</span>
    </div>
  );
}

// ── FlowDiagram ───────────────────────────────────────────────────────────────
function FlowDiagram({ agentStatus, balanceIncreased }: { agentStatus: AgentStatus; balanceIncreased: boolean }) {
  const active = useMemo(() => {
    const s = new Set<string>();
    if (agentStatus !== 'idle') { s.add('agent'); s.add('proxy'); }
    if (agentStatus === 'running' || agentStatus === 'done') s.add('chain');
    if (balanceIncreased) { s.add('dodo'); s.add('bank'); }
    return s;
  }, [agentStatus, balanceIncreased]);

  const edges = useMemo(() => {
    const e = new Set<number>();
    if (agentStatus !== 'idle') e.add(0);
    if (agentStatus === 'running' || agentStatus === 'done') e.add(1);
    if (agentStatus === 'done') e.add(2);
    if (balanceIncreased) { e.add(2); e.add(3); }
    return e;
  }, [agentStatus, balanceIncreased]);

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', minWidth: 580, gap: 0 }}>
        {FLOW_NODES.map((node, i) => (
          <React.Fragment key={node.id}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: '0 0 auto', width: 108 }}>
              <div
                style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: active.has(node.id) ? `${node.color}18` : 'var(--color-background-secondary)',
                  border: `2px solid ${active.has(node.id) ? node.color : 'var(--color-border-tertiary)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, transition: 'all .4s',
                }}
                className={active.has(node.id) ? 'dr-nglow' : ''}
              >{node.icon}</div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: active.has(node.id) ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)', transition: 'color .3s' }}>{node.label}</div>
                <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginTop: 1 }}>{node.sub}</div>
              </div>
            </div>
            {i < FLOW_NODES.length - 1 && (
              <div style={{ flex: 1, height: 52, marginBottom: 28, display: 'flex', alignItems: 'center', position: 'relative' }}>
                <div style={{ width: '100%', height: 2, borderRadius: 1, background: edges.has(i) ? FLOW_NODES[i].color : 'var(--color-border-tertiary)', transition: 'background .5s' }} />
                {edges.has(i) && <div style={{ position: 'absolute', width: 8, height: 8, borderRadius: '50%', background: FLOW_NODES[i].color }} className="dr-fdot" />}
                <div style={{ position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)', width: 0, height: 0, borderTop: '5px solid transparent', borderBottom: '5px solid transparent', borderLeft: `7px solid ${edges.has(i) ? FLOW_NODES[i].color : 'var(--color-border-tertiary)'}`, transition: 'border-left-color .5s' }} />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// ── StepNum ───────────────────────────────────────────────────────────────────
function StepNum({ n, done, active }: { n: number; done: boolean; active: boolean }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 600, transition: 'all .3s',
      background: done ? '#ecfdf5' : active ? '#eff6ff' : 'var(--color-background-secondary)',
      color: done ? '#059669' : active ? '#2563eb' : 'var(--color-text-tertiary)',
      border: `1.5px solid ${done ? '#a7f3d0' : active ? '#bfdbfe' : 'var(--color-border-tertiary)'}`,
    }}>{done ? '✓' : n}</div>
  );
}

// ── White receipt card ────────────────────────────────────────────────────────
function WhiteCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="dr-slidein" style={{
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16,
      padding: '20px 24px', width: 280,
      boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
      fontFamily: "'DM Sans',sans-serif",
    }}>
      <div style={{ fontSize: 10, color: '#9ca3af', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>{title}</div>
      {children}
    </div>
  );
}

function KVRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 9 }}>
      <span style={{ fontSize: 12, color: '#9ca3af', flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 12, color: '#111827', fontWeight: 500, textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
    </div>
  );
}

// ── Terminal ──────────────────────────────────────────────────────────────────
function Terminal({ logs }: { logs: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [logs]);

  const colors: Record<LogTarget, string> = { agent: '#34d399', agent_err: '#f87171', system: '#a78bfa', proxy: '#f59e0b', dummy: '#38bdf8' };
  const bgs: Record<LogTarget, string> = { agent: '#064e3b20', agent_err: '#7f1d1d20', system: '#4c1d9520', proxy: '#78350f20', dummy: '#0c4a6e20' };

  return (
    <div style={{ background: '#0d1117', borderRadius: 12, overflow: 'hidden', border: '1px solid #1f2937' }}>
      <div style={{ background: '#161b22', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #1f2937' }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', opacity: .8 }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b', opacity: .8 }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', opacity: .8 }} />
        <span style={{ marginLeft: 8, fontSize: 11, color: '#4b5563', fontFamily: "'IBM Plex Mono',monospace" }}>paygate.log — live agent output</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#374151', fontFamily: "'IBM Plex Mono',monospace" }}>{logs.length} lines</span>
      </div>
      <div ref={ref} style={{ height: 400, overflowY: 'auto', padding: 16, fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {logs.length === 0 && (
          <div style={{ color: '#374151', textAlign: 'center', padding: '60px 0', fontStyle: 'italic' }}>
            <div style={{ fontSize: 24, marginBottom: 10 }}>▶</div>
            Run the agent to see live output here
          </div>
        )}
        {logs.map((log, i) => (
          <div key={i} className="dr-logline" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '2px 8px', borderRadius: 4, background: bgs[log.target] ?? '#ffffff08' }}>
            <span style={{ color: colors[log.target] ?? '#9ca3af', width: 68, flexShrink: 0, fontSize: 10, paddingTop: 1, opacity: .85 }}>[{log.target}]</span>
            <span style={{ color: colors[log.target] ?? '#d1d5db', flex: 1, whiteSpace: 'pre-wrap' }}>{log.text}</span>
            <span style={{ color: '#374151', fontSize: 10, flexShrink: 0 }}>{fmtTime(log.ts)}</span>
          </div>
        ))}
      </div>
      <div style={{ background: '#161b22', padding: '8px 16px', borderTop: '1px solid #1f2937', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {(Object.entries(colors) as [LogTarget, string][]).map(([t, c]) => (
          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />
            <span style={{ fontSize: 10, color: '#4b5563', fontFamily: "'IBM Plex Mono',monospace" }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── ApiForm ───────────────────────────────────────────────────────────────────
function ApiForm({ data, onChange }: { data: ApiFormData; onChange: (d: ApiFormData) => void }) {
  const F = (label: string, key: keyof ApiFormData, placeholder = '', type = 'text') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>
        {label}{key !== 'apiKey' && <span style={{ color: '#ef4444' }}> *</span>}
      </label>
      <input type={type} value={data[key]} placeholder={placeholder}
        onChange={e => onChange({ ...data, [key]: e.target.value })}
        style={{ width: '100%', boxSizing: 'border-box' }} />
    </div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {F('API Endpoint', 'endpoint', 'http://localhost:8080/v1/data')}
      {F('API Key (optional)', 'apiKey', 'sk_live_…', 'password')}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Amount <span style={{ color: '#ef4444' }}>*</span></label>
          <input type="number" value={data.amount} onChange={e => onChange({ ...data, amount: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Currency <span style={{ color: '#ef4444' }}>*</span></label>
          <select value={data.currency} onChange={e => onChange({ ...data, currency: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }}>
            <option>USDC</option><option>ETH</option><option>USDT</option>
          </select>
        </div>
      </div>
      {F('Merchant Name', 'merchant', 'Acme Store')}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Network <span style={{ color: '#ef4444' }}>*</span></label>
        <select value={data.network} onChange={e => onChange({ ...data, network: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }}>
          <option>Solana Devnet</option><option>Base Mainnet</option><option>Ethereum Mainnet</option><option>Base Sepolia (testnet)</option>
        </select>
      </div>
      {!allFilled(data) && (
        <p style={{ fontSize: 11, color: '#f59e0b', marginTop: 2 }}>⚠ Fill all required fields <span style={{ color: '#ef4444' }}>(*)</span> to enable the API call.</p>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function DemoRunner() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [dataMode, setDataMode] = useState<DataMode>('dummy');
  const [apiForm, setApiForm] = useState<ApiFormData>(DEFAULT_FORM);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [newLogCount, setNewLogCount] = useState(0);
  const [txSig, setTxSig] = useState<string | null>(null);
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [proxyStatus, setProxyStatus] = useState<SvcStatus>('unknown');
  const [dummyStatus, setDummyStatus] = useState<SvcStatus>('unknown');

  // Poll Solana balance once agent is running
  const pollEnabled = agentStatus === 'running' || agentStatus === 'done';
  const { balance, increased: balanceIncreased } = useSolanaBalance(
    AGENT_WALLET || undefined,
    { enabled: pollEnabled },
  );

  // ── Probe services ─────────────────────────────────────────────────────────
  useEffect(() => {
    const probe = async (url: string, set: (s: SvcStatus) => void) => {
      try { await fetch(url, { method: 'GET', mode: 'no-cors', signal: AbortSignal.timeout(2500) }); set('live'); }
      catch { set('unreachable'); }
    };
    const run = () => {
      probe('http://localhost:8080/health', setProxyStatus);
      probe('http://localhost:9000/', setDummyStatus);
    };
    run();
    const id = setInterval(run, 15_000);
    return () => clearInterval(id);
  }, []);

  // ── Add log ────────────────────────────────────────────────────────────────
  const addLog = useCallback((entry: Omit<LogEntry, 'ts'>) => {
    setLogs(prev => [...prev, { ...entry, ts: Date.now() }]);
    setNewLogCount(n => n + 1);
  }, []);

  // ── SSE runner ─────────────────────────────────────────────────────────────
  const runAgent = useCallback(async (formData?: ApiFormData) => {
    if (agentStatus !== 'idle') return;
    setAgentStatus('starting');
    setNewLogCount(0);

    let res: Response;
    try {
      res = await fetch('/api/run-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData ?? {}),
      });
    } catch (err) {
      addLog({ target: 'system', text: `Network error: ${String(err)}` });
      setAgentStatus('error');
      return;
    }

    if (!res.body) {
      addLog({ target: 'system', text: 'No response body — check the API route.' });
      setAgentStatus('error');
      return;
    }

    setAgentStatus('running');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });

      const parts = buf.split('\n\n');
      buf = parts.pop() ?? '';

      for (const part of parts) {
        const line = part.startsWith('data: ') ? part.slice(6) : part;
        if (!line.trim()) continue;

        let msg: { type: string; text: string; ts: number };
        try { msg = JSON.parse(line); } catch { continue; }

        if (msg.type === 'done') {
          setAgentStatus(msg.text === 'success' ? 'done' : 'error');
          continue;
        }

        // Detect Solana tx signature (87-88 char base58)
        const sigMatch = msg.text.match(/[1-9A-HJ-NP-Za-km-z]{87,88}/);
        if (sigMatch) setTxSig(sigMatch[0]);

        // Detect JSON data payload from the dummy server
        const jsonStart = msg.text.indexOf('{');
        if (jsonStart !== -1 && msg.text.includes('"status"')) {
          try {
            const parsed = JSON.parse(msg.text.slice(jsonStart));
            if (parsed?.data) setApiResponse(String(parsed.data));
          } catch { /* partial */ }
        }

        const VALID_TARGETS: LogTarget[] = ['agent', 'agent_err', 'system', 'proxy', 'dummy'];
        addLog({
          target: VALID_TARGETS.includes(msg.type as LogTarget)
            ? (msg.type as LogTarget) : 'agent',
          text: msg.text,
        });
      }
    }
  }, [agentStatus, addLog]);

  const handleReset = () => {
    setAgentStatus('idle');
    setLogs([]); setTxSig(null); setApiResponse(null);
    setDataMode('dummy'); setApiForm(DEFAULT_FORM); setNewLogCount(0);
  };

  const handleTabSwitch = (t: ActiveTab) => {
    setActiveTab(t);
    if (t === 'terminal') setNewLogCount(0);
  };

  const step1Done = true; // services are always manually started
  const step2Done = agentStatus === 'done';
  const step3Done = balanceIncreased;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="dr-root" style={{ maxWidth: 860, margin: '0 auto', padding: '24px 0' }}>
      <style>{CSS}</style>

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>⚡</div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--color-text-primary)', letterSpacing: -0.3 }}>PayGate Demo</h2>
              <div style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>AI-native micropayments via x402 protocol</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <ServicePill label="Proxy :8080" status={proxyStatus} />
            <ServicePill label="Dummy :9000" status={dummyStatus} />
            {AGENT_WALLET && balance !== null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 20, background: '#f0fdf4', border: '1px solid #86efac40' }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#059669' }}>{balance.toFixed(4)} USDC</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--color-background-secondary)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        {(['dashboard', 'terminal'] as const).map(tab => (
          <button key={tab} className="dr-tab dr-btn" onClick={() => handleTabSwitch(tab)} style={{ padding: '7px 18px', borderRadius: 7, border: 'none', fontSize: 13, fontWeight: 500, background: activeTab === tab ? 'var(--color-background-primary)' : 'transparent', color: activeTab === tab ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', boxShadow: activeTab === tab ? '0 1px 4px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            {tab === 'dashboard' ? '📊 Dashboard' : '⌨ Terminal'}
            {tab === 'terminal' && newLogCount > 0 && (
              <span style={{ background: '#3b82f6', color: 'white', fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 8, minWidth: 18, textAlign: 'center' }}>{newLogCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* ════════ DASHBOARD ════════ */}
      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Flow diagram */}
          <div style={{ background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 }}>Live payment flow</div>
            <FlowDiagram agentStatus={agentStatus} balanceIncreased={balanceIncreased} />
          </div>

          {/* Steps */}
          <div style={{ background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 14, padding: '20px 24px' }}>

            {/* Step 1 — services (already running) */}
            <div style={{ display: 'flex', gap: 16, paddingBottom: 20 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <StepNum n={1} done={true} active={false} />
                <div style={{ width: 1.5, flex: 1, minHeight: 32, marginTop: 4, background: '#a7f3d0' }} />
              </div>
              <div style={{ flex: 1, paddingTop: 4 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Start services manually</div>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>Run these in two terminal windows before the demo. The UI probes them every 15 s.</div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Rust proxy', cmd: 'cd proxy && cargo run' },
                    { label: 'Dummy API', cmd: 'cd dummy_api && python3 -m http.server 9000' },
                  ].map(({ label, cmd }) => (
                    <div key={label} style={{ background: 'var(--color-background-secondary)', borderRadius: 8, padding: '8px 12px', border: '0.5px solid var(--color-border-tertiary)', fontSize: 12, fontFamily: "'IBM Plex Mono',monospace" }}>
                      <div style={{ color: 'var(--color-text-tertiary)', marginBottom: 3 }}>{label}</div>
                      <div style={{ color: 'var(--color-text-primary)', fontWeight: 500 }}>{cmd}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ borderTop: '0.5px solid var(--color-border-tertiary)', margin: '0 0 20px' }} />

            {/* Step 2 — run agent */}
            <div style={{ display: 'flex', gap: 16, paddingBottom: 20 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <StepNum n={2} done={step2Done} active={agentStatus !== 'idle'} />
                <div style={{ width: 1.5, flex: 1, minHeight: 32, marginTop: 4, background: step2Done ? '#a7f3d0' : 'var(--color-border-tertiary)' }} />
              </div>
              <div style={{ flex: 1, paddingTop: 4 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Configure &amp; run the AI agent</div>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                  The agent sends <code style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 11 }}>GET /v1/data</code> → receives a real 402 → pays 0.001 USDC on Solana Devnet → retries with the tx signature as proof → gets the data.
                </div>

                {/* Mode toggle */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  {(['dummy', 'custom'] as const).map(mode => (
                    <button key={mode} className="dr-btn" onClick={() => setDataMode(mode)} style={{ padding: '6px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1.5px solid', background: dataMode === mode ? '#eff6ff' : 'transparent', color: dataMode === mode ? '#2563eb' : 'var(--color-text-secondary)', borderColor: dataMode === mode ? '#bfdbfe' : 'var(--color-border-tertiary)' }}>
                      {mode === 'dummy' ? '🧪 Dummy data' : '🔗 My API'}
                    </button>
                  ))}
                </div>

                {dataMode === 'dummy' ? (
                  <div style={{ background: 'var(--color-background-secondary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 10, padding: '12px 14px', marginBottom: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>What this run does</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 20px' }}>
                      {[
                        ['Endpoint', 'localhost:8080/v1/data'],
                        ['Amount', '0.001 USDC'],
                        ['Network', 'Solana Devnet'],
                        ['Proxy', ':8080 (x402 intercept)'],
                        ['Dummy API', ':9000 (python http.server)'],
                        ['Settlement', 'Dodo (async, Rust)'],
                      ].map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', gap: 6 }}>
                          <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>{k}:</span>
                          <span style={{ fontSize: 12, color: 'var(--color-text-primary)', fontWeight: 500 }}>{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ marginBottom: 14 }}>
                    <ApiForm data={apiForm} onChange={setApiForm} />
                  </div>
                )}

                <button
                  className="dr-btn"
                  onClick={() => runAgent(dataMode === 'custom' ? apiForm : undefined)}
                  disabled={dataMode === 'dummy' ? agentStatus !== 'idle' : !canRunCustom()}
                  style={{
                    padding: '10px 24px', borderRadius: 9, border: 'none', fontSize: 13, fontWeight: 600,
                    background: agentStatus === 'idle'
                      ? 'linear-gradient(135deg,#8b5cf6,#6d28d9)'
                      : agentStatus === 'error'
                        ? 'linear-gradient(135deg,#ef4444,#b91c1c)'
                        : 'var(--color-background-secondary)',
                    color: agentStatus === 'idle' || agentStatus === 'error' ? 'white' : 'var(--color-text-tertiary)',
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                  {agentStatus === 'idle' && '▶ Run agent'}
                  {agentStatus === 'starting' && '⏳ Starting agent…'}
                  {agentStatus === 'running' && '⛓ Paying on-chain…'}
                  {agentStatus === 'done' && '✓ Payment complete'}
                  {agentStatus === 'error' && '✕ Agent error — check terminal'}
                </button>

                {agentStatus === 'running' && (
                  <p className="dr-fadein" style={{ fontSize: 12, color: 'var(--color-text-tertiary)', marginTop: 8 }}>
                    Watch the flow diagram activate in real time. Switch to Terminal for raw output.
                  </p>
                )}
              </div>
            </div>

            <div style={{ borderTop: '0.5px solid var(--color-border-tertiary)', margin: '0 0 20px' }} />

            {/* Step 3 — on-chain confirmation */}
            <div style={{ display: 'flex', gap: 16, opacity: agentStatus === 'idle' ? .4 : 1, transition: 'opacity .3s' }}>
              <div style={{ flexShrink: 0 }}>
                <StepNum n={3} done={step3Done} active={step2Done && !step3Done} />
              </div>
              <div style={{ flex: 1, paddingTop: 4 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>On-chain confirmation &amp; settlement</div>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                  The UI polls your agent wallet's Devnet USDC balance. The moment it increases, the Dodo + Bank nodes light up. Fiat settlement runs asynchronously inside the Rust proxy.
                  {!AGENT_WALLET && (
                    <span style={{ display: 'block', marginTop: 6, color: '#f59e0b', fontWeight: 500 }}>
                      ⚠ Add NEXT_PUBLIC_AGENT_WALLET to frontend/.env.local to enable balance polling.
                    </span>
                  )}
                </div>
                {AGENT_WALLET && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ fontSize: 12, fontFamily: "'IBM Plex Mono',monospace", background: 'var(--color-background-secondary)', padding: '6px 12px', borderRadius: 8, border: '0.5px solid var(--color-border-tertiary)', color: 'var(--color-text-secondary)' }}>
                      {AGENT_WALLET.slice(0, 8)}…{AGENT_WALLET.slice(-6)}
                    </div>
                    {balance !== null && (
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#059669', background: '#ecfdf5', padding: '6px 12px', borderRadius: 8, border: '1px solid #a7f3d0' }}>
                        {balance.toFixed(6)} USDC
                      </div>
                    )}
                    {balanceIncreased && (
                      <div className="dr-fadein" style={{ fontSize: 12, fontWeight: 600, color: '#7c3aed', background: '#f5f3ff', padding: '6px 12px', borderRadius: 8, border: '1px solid #c4b5fd' }}>
                        ✓ Balance increased — payment confirmed
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live receipts */}
          {(txSig || apiResponse || balanceIncreased) && (
            <div className="dr-fadein">
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 }}>Live payment dashboard</div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>

                {txSig && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>Transaction receipt</div>
                    <WhiteCard title="PayGate Receipt · Solana Devnet">
                      <KVRow label="Status" value="✓ CONFIRMED" />
                      <KVRow label="Network" value="Solana Devnet" />
                      <KVRow label="Tx Sig" value={txSig.slice(0, 20) + '…'} />
                      <KVRow label="Amount" value="0.001 USDC" />
                      <KVRow label="Protocol" value="x402 v1" />
                      <a
                        href={`https://solscan.io/tx/${txSig}?cluster=devnet`}
                        target="_blank" rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 11, color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}
                      >↗ View on Solscan</a>
                    </WhiteCard>
                  </div>
                )}

                {apiResponse && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>API response (unlocked)</div>
                    <WhiteCard title="Dummy server · :9000/v1/data">
                      <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#111827', fontWeight: 500, lineHeight: 1.6, border: '1px solid #f3f4f6', marginBottom: 10 }}>
                        {apiResponse}
                      </div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20, border: '1px solid #a7f3d0' }}>
                        ✓ 200 OK — payment verified
                      </div>
                    </WhiteCard>
                  </div>
                )}

                {balanceIncreased && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginBottom: 8 }}>Dodo settlement (async)</div>
                    <WhiteCard title="Dodo Settlement">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>💰</div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>USDC → Fiat</div>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>Handled by Rust proxy</div>
                        </div>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.7, marginBottom: 12 }}>
                        The Rust proxy detected the USDC deposit and initiated fiat conversion via Dodo. INR will be wired to the merchant's bank at the next settlement interval.
                      </div>
                      <div style={{ padding: '8px 12px', background: '#ecfdf5', borderRadius: 8, fontSize: 12, fontWeight: 600, color: '#059669', border: '1px solid #a7f3d0', textAlign: 'center' }}>
                        ✓ Settlement in progress
                      </div>
                    </WhiteCard>
                  </div>
                )}

                {/* Metric tiles */}
                {step2Done && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 150 }} className="dr-fadein">
                    {[
                      { label: 'Amount paid', value: '0.001 USDC', color: '#3b82f6', bg: '#eff6ff' },
                      { label: 'Protocol', value: 'x402 v1', color: '#8b5cf6', bg: '#f5f3ff' },
                      { label: 'Network', value: 'Sol Devnet', color: '#059669', bg: '#ecfdf5' },
                      { label: 'Agent', value: 'Autonomous', color: '#d97706', bg: '#fffbeb' },
                    ].map(c => (
                      <div key={c.label} style={{ background: c.bg, borderRadius: 10, padding: '10px 14px', border: `1px solid ${c.color}20` }}>
                        <div style={{ fontSize: 10, color: c.color, opacity: .7, marginBottom: 3 }}>{c.label}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: c.color }}>{c.value}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reset */}
          {agentStatus !== 'idle' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="dr-btn" onClick={handleReset} style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 500, border: '0.5px solid var(--color-border-secondary)', background: 'transparent', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                ↺ Reset demo
              </button>
            </div>
          )}
        </div>
      )}

      {/* ════════ TERMINAL ════════ */}
      {activeTab === 'terminal' && (
        <div className="dr-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Real-time stdout + stderr from <code style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12 }}>node index.js</code> running in <code style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12 }}>../agent</code>. Switch to Dashboard to trigger.
          </div>
          <Terminal logs={logs} />
          {logs.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="dr-btn" onClick={() => setLogs([])} style={{ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 500, border: '0.5px solid var(--color-border-secondary)', background: 'transparent', color: 'var(--color-text-secondary)' }}>
                Clear logs
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  function canRunCustom() { return agentStatus === 'idle' && allFilled(apiForm); }
}