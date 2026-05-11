import React from "react";
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Agent, Vault } from '../lib/types';
import { Bot, Plus, Loader2, Wallet, ToggleLeft, ToggleRight } from 'lucide-react';

interface Props {
  userId: string;
  onAgentCreated: (agent: Agent, vault: Vault) => void;
}

function randomSolanaAddress() {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const prefix = [1, 2, 3, 4][Math.floor(Math.random() * 4)];
  const body = Array.from({ length: 42 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${prefix}${body}`;
}

export default function AgentIntegrationForm({ userId, onAgentCreated }: Props) {
  const [name, setName] = useState('');
  const [initialBalance, setInitialBalance] = useState('0.05');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');

    try {
      const solanaAddress = randomSolanaAddress();

      const { data: agent, error: agentErr } = await supabase
        .from('agents')
        .insert({
          user_id: userId,
          name: name.trim(),
          solana_address: solanaAddress,
          status: 'active',
        })
        .select()
        .single();

      if (agentErr || !agent) throw agentErr || new Error('Agent creation failed');

      const { data: vault, error: vaultErr } = await supabase
        .from('vaults')
        .insert({
          agent_id: agent.id,
          usdc_balance: parseFloat(initialBalance) || 0.05,
          total_spent: 0,
          auto_pay_enabled: true,
        })
        .select()
        .single();

      if (vaultErr || !vault) throw vaultErr || new Error('Vault creation failed');

      onAgentCreated(agent as Agent, vault as Vault);
      setName('');
      setInitialBalance('0.05');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-700 flex items-center gap-2">
        <Bot size={18} className="text-cyan-400" />
        <h3 className="text-white font-semibold">Register New Agent</h3>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label className="block text-slate-400 text-xs mb-1.5 font-medium">Agent Name</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. AgriAnalyzer-v2"
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
          />
        </div>

        <div>
          <label className="block text-slate-400 text-xs mb-1.5 font-medium">Initial USDC Balance</label>
          <div className="relative">
            <Wallet size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="number"
              step="0.001"
              min="0"
              value={initialBalance}
              onChange={e => setInitialBalance(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg pl-9 pr-16 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">USDC</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ToggleRight size={16} className="text-cyan-400" />
          Auto-pay enabled by default (agent pays 402 invoices automatically)
        </div>

        {error && (
          <div className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-950 font-semibold text-sm py-2.5 rounded-lg transition-colors"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {loading ? 'Deploying Agent...' : 'Deploy Agent'}
        </button>
      </form>
    </div>
  );
}
