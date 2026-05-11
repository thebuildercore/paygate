import React from "react";
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Transaction, AvailableApi } from '../lib/types';
import {
  ChevronDown, ChevronUp, Clock, Hash, Globe, Banknote,
  ArrowUpRight, ArrowDownLeft, Loader2, RefreshCw
} from 'lucide-react';

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  pending: { color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', dot: 'bg-amber-400' },
  confirmed: { color: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/20', dot: 'bg-cyan-400' },
  settled: { color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20', dot: 'bg-emerald-400' },
  failed: { color: 'text-red-400', bg: 'bg-red-400/10', border: 'border-red-400/20', dot: 'bg-red-400' },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function shortSignature(sig: string) {
  if (!sig || sig.length < 12) return sig || '—';
  return `${sig.slice(0, 6)}...${sig.slice(-4)}`;
}

interface Props {
  agentId: string;
  apiMap: Record<string, AvailableApi>;
}

export default function TransactionFeed({ agentId, apiMap }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('agent_id', agentId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setTransactions(data as Transaction[]);
    setLoading(false);
  }, [agentId]);

  useEffect(() => {
    fetchTransactions();
    const interval = setInterval(fetchTransactions, 5000);
    return () => clearInterval(interval);
  }, [fetchTransactions]);

  const toggle = (id: string) => {
    setExpanded(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const totalUsdc = transactions.reduce((s, t) => s + (t.status === 'settled' || t.status === 'confirmed' ? t.amount_usdc : 0), 0);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Banknote size={16} className="text-cyan-400" />
          <h3 className="text-white font-semibold text-sm">Transaction Records</h3>
          <span className="text-slate-600 text-xs font-mono ml-2">{transactions.length} txns</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">Settled: <span className="text-emerald-400 font-mono">${totalUsdc.toFixed(3)}</span></span>
          <button
            onClick={() => { setLoading(true); fetchTransactions(); }}
            className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading && transactions.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={20} className="animate-spin text-cyan-400" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center text-slate-600 text-sm">
          No transactions yet. Connect to an API and make a call.
        </div>
      ) : (
        <div className="divide-y divide-slate-800">
          {transactions.map(tx => {
            const api = apiMap[tx.api_id];
            const isExpanded = expanded.has(tx.id);
            const status = STATUS_CONFIG[tx.status] || STATUS_CONFIG.pending;

            return (
              <div key={tx.id} className="animate-fadeIn">
                {/* Collapsed card */}
                <button
                  onClick={() => toggle(tx.id)}
                  className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-800/40 transition-colors"
                >
                  {/* Status dot */}
                  <div className="relative shrink-0">
                    <span className={`w-2 h-2 rounded-full block ${status.dot}`} />
                    {tx.status === 'pending' && (
                      <span className={`absolute inset-0 w-2 h-2 rounded-full ${status.dot} animate-ping`} />
                    )}
                  </div>

                  {/* Direction icon */}
                  <div className={`shrink-0 p-1 rounded ${status.bg}`}>
                    {tx.status === 'failed' ? <ArrowUpRight size={12} className={status.color} /> : <ArrowDownLeft size={12} className={status.color} />}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-xs font-semibold truncate">
                        {api?.name || 'Unknown API'}
                      </span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${status.bg} ${status.border} ${status.color}`}>
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-slate-600 text-[10px] font-mono mt-0.5">
                      {tx.request_method} {tx.request_path || api?.endpoint?.replace('https://', '').split('/')[0] || '/'} · {formatTime(tx.created_at)}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right shrink-0">
                    <div className="text-cyan-400 text-xs font-bold font-mono">-${tx.amount_usdc.toFixed(3)}</div>
                    <div className="text-emerald-400/60 text-[10px] font-mono">+₹{tx.amount_inr.toFixed(3)}</div>
                  </div>

                  {/* Expand chevron */}
                  <div className="shrink-0 text-slate-600">
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-4 pb-4 animate-fadeIn">
                    <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5">Transaction Signature</div>
                        <div className="text-white font-mono break-all">{tx.solana_tx_signature || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5">Dodo Payment Address</div>
                        <div className="text-white font-mono break-all">{tx.dodo_address || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5">HTTP Status</div>
                        <div className={`font-mono font-bold ${tx.http_status === 200 ? 'text-emerald-400' : tx.http_status === 402 ? 'text-amber-400' : 'text-red-400'}`}>
                          {tx.http_status}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5">Request</div>
                        <div className="text-white font-mono">{tx.request_method} {tx.request_path || '/'}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5 flex items-center gap-1"><Clock size={10} /> Created</div>
                        <div className="text-white font-mono">{formatDate(tx.created_at)} {formatTime(tx.created_at)}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-0.5 flex items-center gap-1"><Hash size={10} /> Confirmed</div>
                        <div className="text-white font-mono">{tx.confirmed_at ? `${formatDate(tx.confirmed_at)} ${formatTime(tx.confirmed_at)}` : 'Pending...'}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-slate-500 text-[10px] mb-0.5 flex items-center gap-1"><Globe size={10} /> Response Preview</div>
                        <pre className="text-green-300/80 font-mono text-[10px] bg-[#0d1117] rounded-lg p-2 mt-1 max-h-24 overflow-auto whitespace-pre-wrap">
                          {tx.response_preview || 'No response data'}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
