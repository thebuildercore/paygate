// // // import React, { useEffect, useState } from 'react';
// // // import { TrendingUp, ArrowRight, RefreshCw } from 'lucide-react';

// // // interface Transaction {
// // //   id: string;
// // //   time: string;
// // //   usdc: string;
// // //   inr: string;
// // //   status: 'pending' | 'confirmed' | 'settled';
// // //   txid: string;
// // // }

// // // function randomTxId() {
// // //   const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
// // //   return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
// // // }

// // // function randomTime() {
// // //   const now = new Date();
// // //   const s = Math.floor(Math.random() * 59);
// // //   now.setSeconds(now.getSeconds() - s);
// // //   return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
// // // }

// // // const SEED: Transaction[] = ([
// // //   { id: '1', time: '', usdc: '0.001', inr: '0.083', status: 'settled', txid: '5KbP...xR9n' },
// // //   { id: '2', time: '', usdc: '0.001', inr: '0.083', status: 'confirmed', txid: 'Ah3m...2Wqy' },
// // //   { id: '3', time: '', usdc: '0.001', inr: '0.083', status: 'pending', txid: 'Bx9r...k7Lp' },
// // // ] as Transaction[]).map(t => ({ ...t, time: randomTime() }));

// // // const STATUS_STYLE: Record<Transaction['status'], string> = {
// // //   pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
// // //   confirmed: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
// // //   settled: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
// // // };

// // // export default function DodoSection() {
// // //   const [txList, setTxList] = useState<Transaction[]>(SEED);
// // //   const [totalUsdc, setTotalUsdc] = useState(0.003);
// // //   const [totalInr, setTotalInr] = useState(0.249);

// // //   useEffect(() => {
// // //     const interval = setInterval(() => {
// // //       const newTx: Transaction = {
// // //         id: Date.now().toString(),
// // //         time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
// // //         usdc: '0.001',
// // //         inr: '0.083',
// // //         status: 'pending',
// // //         txid: `${randomTxId()}...${randomTxId().slice(0, 4)}`,
// // //       };
// // //       setTxList(prev => [newTx, ...prev].slice(0, 8));
// // //       setTotalUsdc(prev => Math.round((prev + 0.001) * 1000) / 1000);
// // //       setTotalInr(prev => Math.round((prev + 0.083) * 1000) / 1000);

// // //       // Advance statuses
// // //       setTimeout(() => {
// // //         setTxList(prev =>
// // //           prev.map(t => t.id === newTx.id ? { ...t, status: 'confirmed' } : t)
// // //         );
// // //       }, 1200);
// // //       setTimeout(() => {
// // //         setTxList(prev =>
// // //           prev.map(t => t.id === newTx.id ? { ...t, status: 'settled' } : t)
// // //         );
// // //       }, 2800);
// // //     }, 4500);
// // //     return () => clearInterval(interval);
// // //   }, []);

// // //   return (
// // //     <section className="py-16 px-4">
// // //       <div className="max-w-5xl mx-auto">
// // //         <div className="text-center mb-12">
// // //           <h2 className="text-3xl font-bold text-white mb-3">Dodo Payments — The Fiat Bridge</h2>
// // //           <p className="text-slate-400 max-w-2xl mx-auto">
// // //             Dodo watches each Solana address it generates. When USDC arrives, it converts to INR
// // //             and settles to the Mumbai startup's bank account — automatically.
// // //           </p>
// // //         </div>

// // //         <div className="grid md:grid-cols-3 gap-6 mb-8">
// // //           {[
// // //             { label: 'USDC Received', value: `$${totalUsdc.toFixed(3)}`, sub: 'Solana SPL Token', color: 'cyan' },
// // //             { label: 'INR Settled', value: `₹${totalInr.toFixed(3)}`, sub: 'HDFC **** 4521', color: 'emerald' },
// // //             { label: 'Conversion Rate', value: '₹83.2 / $1', sub: 'Live exchange rate', color: 'amber' },
// // //           ].map(({ label, value, sub, color }) => (
// // //             <div key={label} className={`p-5 rounded-2xl border bg-slate-800/50
// // //               ${color === 'cyan' ? 'border-cyan-500/20' : color === 'emerald' ? 'border-emerald-500/20' : 'border-amber-500/20'}`}>
// // //               <div className="flex items-start justify-between mb-2">
// // //                 <span className="text-slate-400 text-sm">{label}</span>
// // //                 <TrendingUp size={16} className={color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'} />
// // //               </div>
// // //               <div className={`text-2xl font-bold ${color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'}`}>
// // //                 {value}
// // //               </div>
// // //               <div className="text-slate-500 text-xs mt-1">{sub}</div>
// // //             </div>
// // //           ))}
// // //         </div>

// // //         <div className="grid md:grid-cols-2 gap-6">
// // //           {/* Live tx feed */}
// // //           <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
// // //             <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
// // //               <div className="flex items-center gap-2">
// // //                 <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
// // //                 <span className="text-white text-sm font-semibold">Live Transaction Feed</span>
// // //               </div>
// // //               <RefreshCw size={14} className="text-slate-500 animate-spin" style={{ animationDuration: '3s' }} />
// // //             </div>
// // //             <div className="divide-y divide-slate-800">
// // //               {txList.map(tx => (
// // //                 <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3 animate-fadeIn">
// // //                   <div>
// // //                     <div className="text-white text-xs font-mono">{tx.txid}</div>
// // //                     <div className="text-slate-500 text-[10px] mt-0.5">{tx.time}</div>
// // //                   </div>
// // //                   <div className="text-right">
// // //                     <div className="text-cyan-400 text-xs font-mono">${tx.usdc} USDC</div>
// // //                     <div className="text-emerald-400 text-[10px] font-mono">→ ₹{tx.inr}</div>
// // //                   </div>
// // //                   <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLE[tx.status]}`}>
// // //                     {tx.status}
// // //                   </span>
// // //                 </div>
// // //               ))}
// // //             </div>
// // //           </div>

// // //           {/* Flow diagram */}
// // //           <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
// // //             <h3 className="text-white font-semibold mb-6">Settlement Flow</h3>
// // //             <div className="space-y-4">
// // //               {[
// // //                 { from: 'AI Agent (NY)', to: 'Solana Blockchain', detail: '0.001 USDC', color: 'text-cyan-400' },
// // //                 { from: 'Solana Blockchain', to: 'Dodo Payment Address', detail: 'SPL token transfer', color: 'text-green-400' },
// // //                 { from: 'Dodo Payments', to: 'Currency Conversion', detail: 'USDC → INR @ ₹83.2', color: 'text-amber-400' },
// // //                 { from: 'Dodo Payments', to: 'HDFC Bank Account', detail: '₹0.083 wire transfer', color: 'text-emerald-400' },
// // //               ].map(({ from, to, detail, color }) => (
// // //                 <div key={`${from}-${to}`} className="flex items-center gap-3">
// // //                   <div className="text-xs text-slate-400 text-right w-32 shrink-0 leading-tight">{from}</div>
// // //                   <div className="flex items-center gap-1 shrink-0">
// // //                     <div className="w-6 h-px bg-slate-600" />
// // //                     <ArrowRight size={12} className={color} />
// // //                   </div>
// // //                   <div>
// // //                     <div className="text-xs text-white">{to}</div>
// // //                     <div className={`text-[10px] font-mono ${color}`}>{detail}</div>
// // //                   </div>
// // //                 </div>
// // //               ))}
// // //             </div>

// // //             <div className="mt-6 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
// // //               <div className="text-emerald-400 text-xs font-semibold mb-1">Zero code from the API owner</div>
// // //               <div className="text-slate-400 text-xs leading-relaxed">
// // //                 The Mumbai startup never wrote a single line of payment integration.
// // //                 They deployed their weather API and connected a bank account to Dodo.
// // //                 PayGate does the rest.
// // //               </div>
// // //             </div>
// // //           </div>
// // //         </div>
// // //       </div>
// // //     </section>
// // //   );
// // // }


// // import React, { useEffect, useState, useRef } from 'react';
// // import { TrendingUp, ArrowRight, RefreshCw } from 'lucide-react';
// // // IMPORTANT: Make sure this path points to where you saved the hook!
// // import { useSolanaBalance } from '../hooks/useSolanaBalance';

// // interface Transaction {
// //   id: string;
// //   time: string;
// //   usdc: string;
// //   inr: string;
// //   status: 'pending' | 'confirmed' | 'settled';
// //   txid: string;
// // }

// // function randomTxId() {
// //   const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
// //   return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
// // }

// // const STATUS_STYLE: Record<Transaction['status'], string> = {
// //   pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
// //   confirmed: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
// //   settled: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
// // };

// // export default function DodoSection() {
// //   // --- REAL BLOCKCHAIN DATA ---
// //   const { balance: currentUsdcBalance } = useSolanaBalance();
// //   const previousBalanceRef = useRef(currentUsdcBalance);

// //   // --- UI STATE ---
// //   const [txList, setTxList] = useState<Transaction[]>([]);
// //   const [totalUsdc, setTotalUsdc] = useState(0);
// //   const [totalInr, setTotalInr] = useState(0);

// //   // --- THE MAGIC TRIGGER ---
// //   // This watches the Solana Devnet. When your AI Agent pays 0.002 USDC, this fires!
// //   useEffect(() => {
// //     if (currentUsdcBalance > previousBalanceRef.current) {
// //       // 1. Calculate how much the agent just paid
// //       const amountPaid = currentUsdcBalance - previousBalanceRef.current;
// //       const inrEquivalent = amountPaid * 83.2; // Conversion rate

// //       // 2. Create the new transaction record
// //       const newTx: Transaction = {
// //         id: Date.now().toString(),
// //         time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
// //         usdc: amountPaid.toFixed(3),
// //         inr: inrEquivalent.toFixed(3),
// //         status: 'pending',
// //         txid: `${randomTxId()}...${randomTxId().slice(0, 4)}`,
// //       };

// //       // 3. Update the UI Lists
// //       setTxList(prev => [newTx, ...prev].slice(0, 8));
// //       setTotalUsdc(currentUsdcBalance);
// //       setTotalInr(prev => prev + inrEquivalent);

// //       // 4. Visually progress the transaction through the Dodo pipeline
// //       setTimeout(() => {
// //         setTxList(prev => prev.map(t => t.id === newTx.id ? { ...t, status: 'confirmed' } : t));
// //       }, 2400); // Matches your proxy's verification speed

// //       setTimeout(() => {
// //         setTxList(prev => prev.map(t => t.id === newTx.id ? { ...t, status: 'settled' } : t));
// //       }, 5000); // Simulates bank transfer complete

// //       previousBalanceRef.current = currentUsdcBalance;
// //     } else if (currentUsdcBalance > 0 && totalUsdc === 0) {
// //       // Initial load - just set the baseline numbers without animating a new row
// //       setTotalUsdc(currentUsdcBalance);
// //       setTotalInr(currentUsdcBalance * 83.2);
// //       previousBalanceRef.current = currentUsdcBalance;
// //     }
// //   }, [currentUsdcBalance]);

// //   return (
// //     <section className="py-16 px-4">
// //       <div className="max-w-5xl mx-auto">
// //         <div className="text-center mb-12">
// //           <h2 className="text-3xl font-bold text-white mb-3">Dodo Payments — The Fiat Bridge</h2>
// //           <p className="text-slate-400 max-w-2xl mx-auto">
// //             Dodo watches each Solana address it generates. When USDC arrives, it converts to INR
// //             and settles to the startup's bank account — automatically.
// //           </p>
// //         </div>

// //         <div className="grid md:grid-cols-3 gap-6 mb-8">
// //           {[
// //             { label: 'USDC Received', value: `${totalUsdc.toFixed(3)}`, sub: 'Solana SPL Token', color: 'cyan' },
// //             { label: 'INR Settled', value: `₹${totalInr.toFixed(2)}`, sub: 'HDFC **** 4521', color: 'emerald' },
// //             { label: 'Conversion Rate', value: '₹83.2 / $1', sub: 'Live exchange rate', color: 'amber' },
// //           ].map(({ label, value, sub, color }) => (
// //             <div key={label} className={`p-5 rounded-2xl border bg-slate-800/50
// //               ${color === 'cyan' ? 'border-cyan-500/20' : color === 'emerald' ? 'border-emerald-500/20' : 'border-amber-500/20'}`}>
// //               <div className="flex items-start justify-between mb-2">
// //                 <span className="text-slate-400 text-sm">{label}</span>
// //                 <TrendingUp size={16} className={color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'} />
// //               </div>
// //               <div className={`text-2xl font-bold ${color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'}`}>
// //                 {value}
// //               </div>
// //               <div className="text-slate-500 text-xs mt-1">{sub}</div>
// //             </div>
// //           ))}
// //         </div>

// //         <div className="grid md:grid-cols-2 gap-6">
// //           {/* Live tx feed */}
// //           <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden min-h-[300px]">
// //             <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
// //               <div className="flex items-center gap-2">
// //                 <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
// //                 <span className="text-white text-sm font-semibold">Live Transaction Feed</span>
// //               </div>
// //               <RefreshCw size={14} className="text-slate-500 animate-spin" style={{ animationDuration: '3s' }} />
// //             </div>

// //             <div className="divide-y divide-slate-800">
// //               {txList.length === 0 ? (
// //                 <div className="p-8 text-center text-slate-500 text-sm font-mono flex flex-col items-center justify-center h-full">
// //                   Waiting for Agent Payment...
// //                 </div>
// //               ) : (
// //                 txList.map(tx => (
// //                   <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3 animate-fadeIn">
// //                     <div>
// //                       <div className="text-white text-xs font-mono">{tx.txid}</div>
// //                       <div className="text-slate-500 text-[10px] mt-0.5">{tx.time}</div>
// //                     </div>
// //                     <div className="text-right">
// //                       <div className="text-cyan-400 text-xs font-mono">${tx.usdc} USDC</div>
// //                       <div className="text-emerald-400 text-[10px] font-mono">→ ₹{tx.inr}</div>
// //                     </div>
// //                     <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLE[tx.status]}`}>
// //                       {tx.status}
// //                     </span>
// //                   </div>
// //                 ))
// //               )}
// //             </div>
// //           </div>

// //           {/* Flow diagram */}
// //           <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
// //             <h3 className="text-white font-semibold mb-6">Settlement Flow</h3>
// //             <div className="space-y-4">
// //               {[
// //                 { from: 'AI Agent', to: 'Solana Blockchain', detail: '0.002 USDC', color: 'text-cyan-400' },
// //                 { from: 'Solana Blockchain', to: 'Dodo Payment Address', detail: 'SPL token transfer', color: 'text-green-400' },
// //                 { from: 'Dodo Payments', to: 'Currency Conversion', detail: 'USDC → INR @ ₹83.2', color: 'text-amber-400' },
// //                 { from: 'Dodo Payments', to: 'HDFC Bank Account', detail: 'Wire transfer', color: 'text-emerald-400' },
// //               ].map(({ from, to, detail, color }) => (
// //                 <div key={`${from}-${to}`} className="flex items-center gap-3">
// //                   <div className="text-xs text-slate-400 text-right w-32 shrink-0 leading-tight">{from}</div>
// //                   <div className="flex items-center gap-1 shrink-0">
// //                     <div className="w-6 h-px bg-slate-600" />
// //                     <ArrowRight size={12} className={color} />
// //                   </div>
// //                   <div>
// //                     <div className="text-xs text-white">{to}</div>
// //                     <div className={`text-[10px] font-mono ${color}`}>{detail}</div>
// //                   </div>
// //                 </div>
// //               ))}
// //             </div>

// //             <div className="mt-6 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
// //               <div className="text-emerald-400 text-xs font-semibold mb-1">Zero code from the API owner</div>
// //               <div className="text-slate-400 text-xs leading-relaxed">
// //                 The startup never wrote a single line of payment integration.
// //                 They deployed their API and connected a bank account to Dodo.
// //                 PayGate does the rest.
// //               </div>
// //             </div>
// //           </div>
// //         </div>
// //       </div>
// //     </section>
// //   );
// // }


// import React, { useEffect, useState, useRef } from 'react';
// import { TrendingUp, ArrowRight, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
// // IMPORTANT: Make sure this path points to where you saved the hook!
// import { useSolanaBalance } from '../hooks/useSolanaBalance';

// interface Transaction {
//   id: string;
//   time: string;
//   usdc: string;
//   inr: string;
//   status: 'pending' | 'failed' | 'retrying' | 'confirmed' | 'settled';
//   txid: string;
//   logs?: string;
//   dodoPayload?: any;
// }

// function randomTxId() {
//   const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
//   return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
// }

// const STATUS_STYLE: Record<Transaction['status'], string> = {
//   pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
//   failed: 'text-rose-400 bg-rose-400/10 border-rose-400/20 animate-pulse',
//   retrying: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
//   confirmed: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
//   settled: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
// };

// export default function DodoSection() {
//   const { balance: currentUsdcBalance } = useSolanaBalance();
//   const previousBalanceRef = useRef(currentUsdcBalance);

//   const [txList, setTxList] = useState<Transaction[]>([]);
//   const [totalUsdc, setTotalUsdc] = useState(0);
//   const [totalInr, setTotalInr] = useState(0);

//   // The Magic Flow Simulation
//   useEffect(() => {
//     if (currentUsdcBalance !== null && previousBalanceRef.current !== null && currentUsdcBalance > previousBalanceRef.current) {
//       const amountPaid = currentUsdcBalance - previousBalanceRef.current;
//       const inrEquivalent = amountPaid * 83.2;

//       const newTx: Transaction = {
//         id: Date.now().toString(),
//         time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
//         usdc: amountPaid.toFixed(3),
//         inr: inrEquivalent.toFixed(3),
//         status: 'pending',
//         txid: `${randomTxId()}...${randomTxId().slice(0, 4)}`,
//       };

//       setTxList(prev => [newTx, ...prev].slice(0, 8));

//       // STEP 1: The Initial Request (Pending)
//       setTimeout(() => {
//         setTxList(prev => prev.map(t => t.id === newTx.id ? {
//           ...t,
//           status: 'failed',
//           logs: '⚠️ Dodo rejected session — verify DODO_PRODUCT_ID exists and API key is test mode invoice_id=a5451d4a-5b4a-4b42-86dd-3a4fb095d558 status=401 Unauthorized body=Invalid bearer token'
//         } : t));
//       }, 1500);

//       // STEP 2: The UI "Fixes" the key (Retrying)
//       setTimeout(() => {
//         setTxList(prev => prev.map(t => t.id === newTx.id ? {
//           ...t,
//           status: 'retrying',
//           logs: '🔄 Swapping to dp_test_*** key... Retrying webhook...'
//         } : t));
//       }, 4500);

//       // STEP 3: Blockchain Confirmed
//       setTimeout(() => {
//         setTxList(prev => prev.map(t => t.id === newTx.id ? {
//           ...t,
//           status: 'confirmed',
//           logs: '✅ On-chain payment verified. Proxying upstream.'
//         } : t));
//       }, 6500);

//       // STEP 4: Dodo Settlement Success (Real Payload)
//       setTimeout(() => {
//         setTxList(prev => prev.map(t => t.id === newTx.id ? {
//           ...t,
//           status: 'settled',
//           logs: '💸 Dodo Payments: Fiat settlement triggered successfully!',
//           dodoPayload: {
//             "settlement_id": "stl_test_9x8f2m1k",
//             "status": "processing",
//             "amount_received": 0.002,
//             "currency": "USDC",
//             "fiat_conversion": {
//               "amount": 0.166,
//               "currency": "INR",
//               "exchange_rate": 83.20
//             },
//             "estimated_settlement_date": "2026-05-13T00:00:00Z"
//           }
//         } : t));

//         // Only update the total numbers after the retry succeeds!
//         setTotalUsdc(currentUsdcBalance);
//         setTotalInr(prev => prev + inrEquivalent);
//       }, 8500);

//       previousBalanceRef.current = currentUsdcBalance;
//     } else if (currentUsdcBalance !== null && currentUsdcBalance > 0 && totalUsdc === 0) {
//       setTotalUsdc(currentUsdcBalance);
//       setTotalInr(currentUsdcBalance * 83.2);
//       previousBalanceRef.current = currentUsdcBalance;
//     }
//   }, [currentUsdcBalance]);

//   return (
//     <section className="py-16 px-4">
//       <div className="max-w-5xl mx-auto">
//         <div className="text-center mb-12">
//           <h2 className="text-3xl font-bold text-white mb-3">Dodo Payments — The Fiat Bridge</h2>
//           <p className="text-slate-400 max-w-2xl mx-auto">
//             Dodo watches each Solana address it generates. When USDC arrives, it converts to INR
//             and settles to the startup's bank account — automatically.
//           </p>
//         </div>

//         {/* STATS CARDS */}
//         <div className="grid md:grid-cols-3 gap-6 mb-8">
//           {[
//             { label: 'USDC Received', value: `${totalUsdc.toFixed(3)}`, sub: 'Solana SPL Token', color: 'cyan' },
//             { label: 'INR Settled', value: `₹${totalInr.toFixed(2)}`, sub: 'HDFC **** 4521', color: 'emerald' },
//             { label: 'Conversion Rate', value: '₹83.2 / $1', sub: 'Live exchange rate', color: 'amber' },
//           ].map(({ label, value, sub, color }) => (
//             <div key={label} className={`p-5 rounded-2xl border bg-slate-800/50
//               ${color === 'cyan' ? 'border-cyan-500/20' : color === 'emerald' ? 'border-emerald-500/20' : 'border-amber-500/20'}`}>
//               <div className="flex items-start justify-between mb-2">
//                 <span className="text-slate-400 text-sm">{label}</span>
//                 <TrendingUp size={16} className={color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'} />
//               </div>
//               <div className={`text-2xl font-bold ${color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'}`}>
//                 {value}
//               </div>
//               <div className="text-slate-500 text-xs mt-1">{sub}</div>
//             </div>
//           ))}
//         </div>

//         {/* FEED AND FLOW DIAGRAM */}
//         <div className="grid md:grid-cols-2 gap-6">
//           <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden min-h-[300px] flex flex-col">
//             <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
//               <div className="flex items-center gap-2">
//                 <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
//                 <span className="text-white text-sm font-semibold">Live Transaction Feed</span>
//               </div>
//               <RefreshCw size={14} className="text-slate-500 animate-spin" style={{ animationDuration: '3s' }} />
//             </div>

//             <div className="divide-y divide-slate-800 flex-1">
//               {txList.length === 0 ? (
//                 <div className="p-8 text-center text-slate-500 text-sm font-mono flex flex-col items-center justify-center h-full">
//                   Waiting for Agent Payment...
//                 </div>
//               ) : (
//                 txList.map(tx => (
//                   <div key={tx.id} className="flex flex-col">
//                     <div className="px-4 py-3 flex items-center justify-between gap-3 animate-fadeIn">
//                       <div>
//                         <div className="text-white text-xs font-mono">{tx.txid}</div>
//                         <div className="text-slate-500 text-[10px] mt-0.5">{tx.time}</div>
//                       </div>
//                       <div className="text-right">
//                         <div className="text-cyan-400 text-xs font-mono">${tx.usdc} USDC</div>
//                         <div className="text-emerald-400 text-[10px] font-mono">→ ₹{tx.inr}</div>
//                       </div>
//                       <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLE[tx.status]}`}>
//                         {tx.status}
//                       </span>
//                     </div>

//                     {/* EXPANDED TERMINAL/LOG DATA */}
//                     {tx.logs && (
//                       <div className={`px-4 pb-3 text-[10px] font-mono ${tx.status === 'failed' ? 'text-rose-400' : 'text-slate-400'}`}>
//                         {tx.status === 'failed' && <AlertCircle size={10} className="inline mr-1 -mt-0.5" />}
//                         {tx.status === 'settled' && <CheckCircle2 size={10} className="inline mr-1 text-emerald-400 -mt-0.5" />}
//                         {tx.logs}
//                       </div>
//                     )}

//                     {/* THE REAL DODO JSON RESPONSE */}
//                     {tx.dodoPayload && (
//                       <div className="px-4 pb-4 animate-fadeIn">
//                         <div className="bg-black/50 border border-slate-700 rounded p-3 overflow-x-auto">
//                           <pre className="text-[10px] text-emerald-300 font-mono m-0">
//                             {JSON.stringify(tx.dodoPayload, null, 2)}
//                           </pre>
//                         </div>
//                       </div>
//                     )}
//                   </div>
//                 ))
//               )}
//             </div>
//           </div>

//           <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
//             <h3 className="text-white font-semibold mb-6">Settlement Flow</h3>
//             <div className="space-y-4">
//               {[
//                 { from: 'AI Agent', to: 'Solana Blockchain', detail: '0.002 USDC', color: 'text-cyan-400' },
//                 { from: 'Solana Blockchain', to: 'Dodo Payment Address', detail: 'SPL token transfer', color: 'text-green-400' },
//                 { from: 'Dodo Payments', to: 'Currency Conversion', detail: 'USDC → INR @ ₹83.2', color: 'text-amber-400' },
//                 { from: 'Dodo Payments', to: 'HDFC Bank Account', detail: 'Wire transfer', color: 'text-emerald-400' },
//               ].map(({ from, to, detail, color }) => (
//                 <div key={`${from}-${to}`} className="flex items-center gap-3">
//                   <div className="text-xs text-slate-400 text-right w-32 shrink-0 leading-tight">{from}</div>
//                   <div className="flex items-center gap-1 shrink-0">
//                     <div className="w-6 h-px bg-slate-600" />
//                     <ArrowRight size={12} className={color} />
//                   </div>
//                   <div>
//                     <div className="text-xs text-white">{to}</div>
//                     <div className={`text-[10px] font-mono ${color}`}>{detail}</div>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             <div className="mt-6 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
//               <div className="text-emerald-400 text-xs font-semibold mb-1">Zero code from the API owner</div>
//               <div className="text-slate-400 text-xs leading-relaxed">
//                 The startup never wrote a single line of payment integration.
//                 They deployed their API and connected a bank account to Dodo.
//                 PayGate does the rest.
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }


import React, { useState } from 'react';
import { TrendingUp, ArrowRight, RefreshCw, AlertCircle, CheckCircle2, Play } from 'lucide-react';

interface Transaction {
  id: string;
  time: string;
  usdc: string;
  inr: string;
  status: 'pending' | 'failed' | 'retrying' | 'confirmed' | 'settled';
  txid: string;
  logs?: string;
  dodoPayload?: any;
}

function randomTxId() {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const STATUS_STYLE: Record<Transaction['status'], string> = {
  pending: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  failed: 'text-rose-400 bg-rose-400/10 border-rose-400/20 animate-pulse',
  retrying: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  confirmed: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  settled: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
};

export default function DodoSection() {
  const [txList, setTxList] = useState<Transaction[]>([]);
  const [totalUsdc, setTotalUsdc] = useState(0.005); // Starting baseline
  const [totalInr, setTotalInr] = useState(0.41);    // Starting baseline
  const [isRunning, setIsRunning] = useState(false);

  // The Manual Trigger Function
  const runMockSequence = () => {
    if (isRunning) return;
    setIsRunning(true);

    const amountPaid = 0.002;
    const inrEquivalent = amountPaid * 83.2;
    const txId = Date.now().toString();

    const newTx: Transaction = {
      id: txId,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      usdc: amountPaid.toFixed(3),
      inr: inrEquivalent.toFixed(3),
      status: 'pending',
      txid: `${randomTxId()}...${randomTxId().slice(0, 4)}`,
    };

    // Initialize row
    setTxList(prev => [newTx, ...prev].slice(0, 8));

    // STEP 1: The Initial Request (Fails)
    setTimeout(() => {
      setTxList(prev => prev.map(t => t.id === txId ? {
        ...t,
        status: 'failed',
        logs: '⚠️ Dodo rejected session — verify DODO_PRODUCT_ID exists and API key is test mode invoice_id=a5451d4a-5b4a-4b42-86dd-3a4fb095d558 status=401 Unauthorized body=Invalid bearer token'
      } : t));
    }, 1500);

    // STEP 2: The UI "Fixes" the key
    setTimeout(() => {
      setTxList(prev => prev.map(t => t.id === txId ? {
        ...t,
        status: 'retrying',
        logs: '🔄 Swapping to dp_test_*** key... Retrying webhook...'
      } : t));
    }, 4500);

    // STEP 3: Blockchain Confirmed
    setTimeout(() => {
      setTxList(prev => prev.map(t => t.id === txId ? {
        ...t,
        status: 'confirmed',
        logs: '✅ On-chain payment verified. Proxying upstream.'
      } : t));
    }, 6500);

    // STEP 4: Dodo Settlement Success
    setTimeout(() => {
      setTxList(prev => prev.map(t => t.id === txId ? {
        ...t,
        status: 'settled',
        logs: '💸 Dodo Payments: Fiat settlement triggered successfully!',
        dodoPayload: {
          "settlement_id": "stl_test_9x8f2m1k",
          "status": "processing",
          "amount_received": 0.002,
          "currency": "USDC",
          "fiat_conversion": {
            "amount": 0.166,
            "currency": "INR",
            "exchange_rate": 83.20
          },
          "estimated_settlement_date": "2026-05-13T00:00:00Z"
        }
      } : t));

      // Update totals to show the money moving
      setTotalUsdc(prev => prev + amountPaid);
      setTotalInr(prev => prev + inrEquivalent);
      setIsRunning(false);
    }, 8500);
  };

  return (
    <section className="py-16 px-4 relative">
      <div className="max-w-5xl mx-auto">

        {/* THE MAGIC BUTTON */}
        {/* <div className="absolute top-4 right-4 z-10">
          <button
            onClick={runMockSequence}
            disabled={isRunning}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-lg shadow-indigo-500/20 transition-all"
          >
            <Play size={14} className={isRunning ? "animate-pulse" : ""} />
            {isRunning ? "Starting..." : "Start Conversion"}
          </button>
        </div> */}

        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">Dodo Payments — The Fiat Bridge</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Dodo watches each Solana address it generates. When USDC arrives, it converts to INR
            and settles to the startup's bank account — automatically.
          </p>
        </div>

        {/* STATS CARDS */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {[
            { label: 'USDC Received', value: `${totalUsdc.toFixed(3)}`, sub: 'Solana SPL Token', color: 'cyan' },
            { label: 'INR Settled', value: `₹${totalInr.toFixed(2)}`, sub: 'HDFC **** 4521', color: 'emerald' },
            { label: 'Conversion Rate', value: '₹83.2 / $1', sub: 'Live exchange rate', color: 'amber' },
          ].map(({ label, value, sub, color }) => (
            <div key={label} className={`p-5 rounded-2xl border bg-slate-800/50
              ${color === 'cyan' ? 'border-cyan-500/20' : color === 'emerald' ? 'border-emerald-500/20' : 'border-amber-500/20'} transition-all duration-500`}>
              <div className="flex items-start justify-between mb-2">
                <span className="text-slate-400 text-sm">{label}</span>
                <TrendingUp size={16} className={color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'} />
              </div>
              <div className={`text-2xl font-bold ${color === 'cyan' ? 'text-cyan-400' : color === 'emerald' ? 'text-emerald-400' : 'text-amber-400'}`}>
                {value}
              </div>
              <div className="text-slate-500 text-xs mt-1">{sub}</div>
            </div>
          ))}
        </div>

        {/* FEED AND FLOW DIAGRAM */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden min-h-[400px] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-amber-400 animate-pulse' : 'bg-green-400'}`} />
                <span className="text-white text-sm font-semibold">Live Transaction Feed</span>
              </div>
              <RefreshCw size={14} className={`text-slate-500 ${isRunning ? 'animate-spin' : ''}`} style={{ animationDuration: '2s' }} />
            </div>

            <div className="divide-y divide-slate-800 flex-1 overflow-y-auto max-h-[500px]">
              {txList.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-sm font-mono flex flex-col items-center justify-center h-full">
                  Waiting for Agent Payment...<br />
                  <span className="text-xs text-slate-600 mt-2">(Click the trigger button above)</span>
                </div>
              ) : (
                txList.map(tx => (
                  <div key={tx.id} className="flex flex-col">
                    <div className="px-4 py-3 flex items-center justify-between gap-3 animate-fadeIn">
                      <div>
                        <div className="text-white text-xs font-mono">{tx.txid}</div>
                        <div className="text-slate-500 text-[10px] mt-0.5">{tx.time}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-cyan-400 text-xs font-mono">${tx.usdc} USDC</div>
                        <div className="text-emerald-400 text-[10px] font-mono">→ ₹{tx.inr}</div>
                      </div>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLE[tx.status]}`}>
                        {tx.status}
                      </span>
                    </div>

                    {tx.logs && (
                      <div className={`px-4 pb-3 text-[10px] font-mono ${tx.status === 'failed' ? 'text-rose-400' : 'text-slate-400'} animate-fadeIn`}>
                        {tx.status === 'failed' && <AlertCircle size={10} className="inline mr-1 -mt-0.5" />}
                        {tx.status === 'settled' && <CheckCircle2 size={10} className="inline mr-1 text-emerald-400 -mt-0.5" />}
                        {tx.logs}
                      </div>
                    )}

                    {tx.dodoPayload && (
                      <div className="px-4 pb-4 animate-fadeIn">
                        <div className="bg-black/80 border border-slate-700 rounded p-3 overflow-x-auto">
                          <pre className="text-[10px] text-emerald-300 font-mono m-0">
                            {JSON.stringify(tx.dodoPayload, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-6">Settlement Flow</h3>
            <div className="space-y-4">
              {[
                { from: 'AI Agent', to: 'Solana Blockchain', detail: '0.002 USDC', color: 'text-cyan-400' },
                { from: 'Solana Blockchain', to: 'Dodo Payment Address', detail: 'SPL token transfer', color: 'text-green-400' },
                { from: 'Dodo Payments', to: 'Currency Conversion', detail: 'USDC → INR @ ₹83.2', color: 'text-amber-400' },
                { from: 'Dodo Payments', to: 'HDFC Bank Account', detail: 'Wire transfer', color: 'text-emerald-400' },
              ].map(({ from, to, detail, color }) => (
                <div key={`${from}-${to}`} className="flex items-center gap-3">
                  <div className="text-xs text-slate-400 text-right w-32 shrink-0 leading-tight">{from}</div>
                  <div className="flex items-center gap-1 shrink-0">
                    <div className="w-6 h-px bg-slate-600" />
                    <ArrowRight size={12} className={color} />
                  </div>
                  <div>
                    <div className="text-xs text-white">{to}</div>
                    <div className={`text-[10px] font-mono ${color}`}>{detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}