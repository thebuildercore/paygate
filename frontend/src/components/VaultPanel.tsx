import React from "react";
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Vault } from '../lib/types';
import { Wallet, TrendingDown, ToggleLeft, ToggleRight, Loader2, RefreshCw } from 'lucide-react';

interface Props {
  agentId: string;
  vault: Vault;
  onVaultUpdate: (vault: Vault) => void;
}

export default function VaultPanel({ agentId, vault, onVaultUpdate }: Props) {
  const [autoPay, setAutoPay] = useState(vault.auto_pay_enabled);
  const [toggling, setToggling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refreshVault = async () => {
    setRefreshing(true);
    const { data } = await supabase
      .from('vaults')
      .select('*')
      .eq('agent_id', agentId)
      .maybeSingle();
    if (data) onVaultUpdate(data as Vault);
    setRefreshing(false);
  };

  const toggleAutoPay = async () => {
    setToggling(true);
    const newVal = !autoPay;
    const { data } = await supabase
      .from('vaults')
      .update({ auto_pay_enabled: newVal })
      .eq('agent_id', agentId)
      .select()
      .maybeSingle();
    if (data) {
      setAutoPay(newVal);
      onVaultUpdate(data as Vault);
    }
    setToggling(false);
  };

  useEffect(() => {
    setAutoPay(vault.auto_pay_enabled);
  }, [vault]);

  const balancePercent = vault.usdc_balance > 0
    ? Math.min(100, (vault.usdc_balance / (vault.usdc_balance + vault.total_spent)) * 100)
    : 0;

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet size={16} className="text-cyan-400" />
          <h3 className="text-white font-semibold text-sm">Agent Vault</h3>
        </div>
        <button
          onClick={refreshVault}
          className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Balance display */}
        <div className="text-center py-3">
          <div className="text-slate-500 text-xs mb-1">USDC Balance</div>
          <div className="text-3xl font-bold text-cyan-400 font-mono">
            ${vault.usdc_balance.toFixed(3)}
          </div>
          <div className="text-slate-600 text-xs mt-1">Solana SPL Token</div>
        </div>

        {/* Balance bar */}
        <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full transition-all duration-700"
            style={{ width: `${balancePercent}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-600">
          <span>Remaining: ${vault.usdc_balance.toFixed(3)}</span>
          <span>Spent: ${vault.total_spent.toFixed(3)}</span>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingDown size={12} className="text-amber-400" />
              <span className="text-slate-500 text-[10px]">Total Spent</span>
            </div>
            <div className="text-amber-400 font-bold font-mono text-sm">${vault.total_spent.toFixed(3)}</div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-slate-500 text-[10px]">Est. Calls Left</span>
            </div>
            <div className="text-white font-bold font-mono text-sm">
              {vault.usdc_balance > 0 ? Math.floor(vault.usdc_balance / 0.001) : 0}
            </div>
          </div>
        </div>

        {/* Auto-pay toggle */}
        <button
          onClick={toggleAutoPay}
          disabled={toggling}
          className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-700 bg-slate-800/40 hover:bg-slate-800/70 transition-colors"
        >
          <div className="flex items-center gap-2">
            {toggling ? (
              <Loader2 size={16} className="animate-spin text-slate-400" />
            ) : autoPay ? (
              <ToggleRight size={20} className="text-cyan-400" />
            ) : (
              <ToggleLeft size={20} className="text-slate-500" />
            )}
            <div className="text-left">
              <div className="text-white text-xs font-semibold">Auto-Pay</div>
              <div className="text-slate-500 text-[10px]">
                {autoPay ? 'Agent pays 402 invoices automatically' : 'Agent waits for manual approval'}
              </div>
            </div>
          </div>
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full
            ${autoPay ? 'text-cyan-400 bg-cyan-400/10' : 'text-slate-500 bg-slate-700'}`}>
            {autoPay ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
    </div>
  );
}
