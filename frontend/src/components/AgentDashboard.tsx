import React from "react";
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Agent, Vault, AvailableApi, Transaction } from '../lib/types';
import AgentIntegrationForm from './AgentIntegrationForm';
import APISelector from './APISelector';
import VaultPanel from './VaultPanel';
import TransactionFeed from './TransactionFeed';
import {
  Bot, LogOut, Loader2, Zap, Radio, ArrowRight, CheckCircle2, XCircle, Clock
} from 'lucide-react';

function randomTxSig() {
  const c = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  return Array.from({ length: 88 }, () => c[Math.floor(Math.random() * c.length)]).join('');
}
function randomDodoAddr() {
  const c = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  return Array.from({ length: 44 }, () => c[Math.floor(Math.random() * c.length)]).join('');
}

const SIMULATED_RESPONSES: Record<string, string> = {
  Weather: JSON.stringify({ forecast: { mumbai: { temp_c: 31, humidity: 88, rainfall_mm: 12.4, soil_moisture: 0.72 } } }, null, 2),
  Finance: JSON.stringify({ ticker: { nifty: 22415.30, sensex: 73890.45, usd_inr: 83.21, timestamp: Date.now() } }, null, 2),
  'AI/NLP': JSON.stringify({ sentiment: { score: 0.72, label: 'bullish', confidence: 0.89, sources: 142 } }, null, 2),
  Logistics: JSON.stringify({ containers: [{ id: 'MSC-4482', status: 'in_transit', eta: '2026-05-12', port: 'Santos' }] }, null, 2),
  Energy: JSON.stringify({ grid: { production_mw: 48200, consumption_mw: 46800, price_eur_mwh: 42.5 } }, null, 2),
  Agriculture: JSON.stringify({ crops: { maize: { yield_tonnes_ha: 4.2, health: 'good' }, beans: { yield_tonnes_ha: 1.8, health: 'fair' } } }, null, 2),
  Transport: JSON.stringify({ status: { line_1: 'delayed', line_2: 'on_time', line_A: 'on_time', delay_min: 8 } }, null, 2),
};

type SimPhase = 'idle' | 'requesting' | 'paying' | 'verifying' | 'complete' | 'failed';

export default function AgentDashboard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [vault, setVault] = useState<Vault | null>(null);
  const [apiMap, setApiMap] = useState<Record<string, AvailableApi>>({});
  const [subscribedApiIds, setSubscribedApiIds] = useState<Set<string>>(new Set());

  const [simPhase, setSimPhase] = useState<SimPhase>('idle');
  const [simApi, setSimApi] = useState<AvailableApi | null>(null);
  const [simLog, setSimLog] = useState<string[]>([]);

  // Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setUserId(data.session.user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const result = isSignUp
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) setAuthError(result.error.message);
    } catch {
      setAuthError('Authentication failed');
    }
    setAuthLoading(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUserId(null);
    setSelectedAgent(null);
    setVault(null);
    setAgents([]);
  };

  // Load agents
  useEffect(() => {
    if (!userId) return;
    supabase.from('agents').select('*').eq('user_id', userId).order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setAgents(data as Agent[]); });
  }, [userId]);

  // Load APIs
  useEffect(() => {
    supabase.from('available_apis').select('*').eq('active', true)
      .then(({ data }) => {
        if (data) {
          const map: Record<string, AvailableApi> = {};
          (data as AvailableApi[]).forEach(a => { map[a.id] = a; });
          setApiMap(map);
        }
      });
  }, []);

  // Load vault when agent selected
  useEffect(() => {
    if (!selectedAgent) { setVault(null); return; }
    supabase.from('vaults').select('*').eq('agent_id', selectedAgent.id).maybeSingle()
      .then(({ data }) => { if (data) setVault(data as Vault); });
  }, [selectedAgent]);

  // Load subscriptions
  useEffect(() => {
    if (!selectedAgent) { setSubscribedApiIds(new Set()); return; }
    supabase.from('agent_api_subscriptions').select('api_id').eq('agent_id', selectedAgent.id)
      .then(({ data }) => {
        if (data) setSubscribedApiIds(new Set(data.map((s: { api_id: string }) => s.api_id)));
      });
  }, [selectedAgent]);

  const onAgentCreated = (agent: Agent, vault: Vault) => {
    setAgents(prev => [agent, ...prev]);
    setSelectedAgent(agent);
    setVault(vault);
  };

  const onSubscribe = (apiId: string) => setSubscribedApiIds(prev => new Set(prev).add(apiId));
  const onUnsubscribe = (apiId: string) => setSubscribedApiIds(prev => { const n = new Set(prev); n.delete(apiId); return n; });

  // Simulate API call
  const simulateCall = async (api: AvailableApi) => {
    if (!selectedAgent || !vault) return;
    if (vault.usdc_balance < api.price_per_call) {
      setSimPhase('failed');
      setSimLog(['Insufficient USDC balance in vault.']);
      setTimeout(() => setSimPhase('idle'), 3000);
      return;
    }

    setSimApi(api);
    setSimPhase('requesting');
    setSimLog([`[Agent] GET ${api.endpoint}/mumbai`]);

    await delay(800);
    setSimLog(prev => [...prev, `[Proxy] 402 Payment Required — x402 invoice generated`, `[Dodo] Generated address ${randomDodoAddr().slice(0, 8)}...`]);
    setSimPhase('paying');

    await delay(1000);
    const txSig = randomTxSig();
    setSimLog(prev => [...prev, `[Agent] Signing USDC transfer: ${api.price_per_call} USDC`, `[Solana] Tx broadcast: ${txSig.slice(0, 12)}...`]);
    setSimPhase('verifying');

    await delay(1200);
    setSimLog(prev => [...prev, `[Proxy] Verifying tx on Solana...`, `[Proxy] Payment confirmed ✓`]);
    setSimPhase('complete');

    const responsePreview = SIMULATED_RESPONSES[api.category] || JSON.stringify({ data: 'ok' }, null, 2);
    const dodoAddr = randomDodoAddr();
    const now = new Date().toISOString();

    // Insert transaction
    const { data: txData } = await supabase.from('transactions').insert({
      agent_id: selectedAgent.id,
      api_id: api.id,
      amount_usdc: api.price_per_call,
      amount_inr: Math.round(api.price_per_call * 83.2 * 1000) / 1000,
      solana_tx_signature: txSig,
      dodo_address: dodoAddr,
      status: 'confirmed',
      http_status: 200,
      request_method: 'GET',
      request_path: api.endpoint.replace('https://', '/'),
      response_preview: responsePreview,
      confirmed_at: now,
    }).select().single();

    // Update vault
    const newBalance = Math.round((vault.usdc_balance - api.price_per_call) * 1000) / 1000;
    const newSpent = Math.round((vault.total_spent + api.price_per_call) * 1000) / 1000;
    const { data: updatedVault } = await supabase.from('vaults')
      .update({ usdc_balance: newBalance, total_spent: newSpent })
      .eq('agent_id', selectedAgent.id)
      .select()
      .maybeSingle();

    if (updatedVault) setVault(updatedVault as Vault);

    // Settle after a moment
    if (txData) {
      setTimeout(async () => {
        await supabase.from('transactions')
          .update({ status: 'settled' })
          .eq('id', (txData as Transaction).id);
      }, 3000);
    }

    setSimLog(prev => [...prev, `[Agent] 200 OK — data received`, `[Dodo] USDC → INR settlement queued`]);

    await delay(2000);
    setSimPhase('idle');
  };

  // Auth gate
  if (!userId) {
    return (
      <section className="py-16 px-4">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Agent Dashboard</h2>
            <p className="text-slate-400 text-sm">Sign in to register agents, connect APIs, and manage your USDC vault</p>
          </div>
          <form onSubmit={handleAuth} className="bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5 font-medium">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30" />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5 font-medium">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30" />
            </div>
            {authError && <div className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{authError}</div>}
            <button type="submit" disabled={authLoading}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 text-slate-950 font-semibold text-sm py-2.5 rounded-lg transition-colors">
              {authLoading ? <Loader2 size={16} className="animate-spin" /> : null}
              {isSignUp ? 'Create Account' : 'Sign In'}
            </button>
            <button type="button" onClick={() => { setIsSignUp(!isSignUp); setAuthError(''); }}
              className="w-full text-center text-slate-500 text-xs hover:text-slate-300 transition-colors">
              {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 px-4" id="dashboard">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">Agent Dashboard</h2>
            <p className="text-slate-400 text-sm">Register agents, connect APIs, manage your USDC vault, and monitor transactions</p>
          </div>
          <button onClick={signOut} className="flex items-center gap-1.5 text-slate-500 hover:text-red-400 text-xs transition-colors">
            <LogOut size={14} /> Sign out
          </button>
        </div>

        {/* Agent selector */}
        {agents.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {agents.map(a => (
              <button
                key={a.id}
                onClick={() => setSelectedAgent(a)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-all
                  ${selectedAgent?.id === a.id
                    ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-400'
                    : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-600 hover:text-white'
                  }`}
              >
                <Bot size={14} />
                {a.name}
                <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'active' ? 'bg-green-400' : 'bg-slate-600'}`} />
              </button>
            ))}
          </div>
        )}

        {/* No agent yet */}
        {!selectedAgent && (
          <div className="grid md:grid-cols-2 gap-6">
            <AgentIntegrationForm userId={userId} onAgentCreated={onAgentCreated} />
            <div className="flex items-center justify-center">
              <div className="text-center text-slate-600">
                <Bot size={48} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">Register your first agent to get started</p>
                <p className="text-xs mt-1">Your agent will receive a Solana wallet and USDC vault</p>
              </div>
            </div>
          </div>
        )}

        {/* Agent selected — full dashboard */}
        {selectedAgent && vault && (
          <div className="space-y-6">
            {/* Top row: Agent info + Vault */}
            <div className="grid md:grid-cols-3 gap-6">
              {/* Agent card */}
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                    <Bot size={20} className="text-cyan-400" />
                  </div>
                  <div>
                    <div className="text-white font-semibold">{selectedAgent.name}</div>
                    <div className="text-slate-500 text-xs font-mono">{selectedAgent.status}</div>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-500">Solana Address</span>
                    <div className="text-white font-mono mt-0.5 break-all">{selectedAgent.solana_address.slice(0, 20)}...{selectedAgent.solana_address.slice(-8)}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Created</span>
                    <div className="text-white font-mono mt-0.5">{new Date(selectedAgent.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <button
                  onClick={() => { setSelectedAgent(null); setVault(null); }}
                  className="mt-4 w-full text-center text-xs text-slate-500 hover:text-white py-1.5 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors"
                >
                  Switch Agent
                </button>
              </div>

              {/* Vault */}
              <div className="md:col-span-2">
                <VaultPanel agentId={selectedAgent.id} vault={vault} onVaultUpdate={setVault} />
              </div>
            </div>

            {/* API Selector + Simulated Call */}
            <div className="grid md:grid-cols-5 gap-6">
              <div className="md:col-span-3">
                <APISelector agentId={selectedAgent.id} userId={userId} onSubscribe={onSubscribe} onUnsubscribe={onUnsubscribe} />
              </div>

              {/* Simulated call panel */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-700 flex items-center gap-2">
                    <Radio size={16} className="text-green-400" />
                    <h3 className="text-white font-semibold text-sm">Live API Call</h3>
                  </div>
                  <div className="p-5 space-y-4">
                    {/* Subscribed APIs as call buttons */}
                    {subscribedApiIds.size === 0 ? (
                      <div className="text-slate-600 text-xs text-center py-4">
                        Connect to an API first, then make a call
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="text-slate-500 text-[10px] uppercase tracking-wider font-medium">Connected APIs — Click to Call</div>
                        {Array.from(subscribedApiIds).map(apiId => {
                          const api = apiMap[apiId];
                          if (!api) return null;
                          const isCalling = simPhase !== 'idle' && simApi?.id === apiId;
                          return (
                            <button
                              key={apiId}
                              onClick={() => simulateCall(api)}
                              disabled={simPhase !== 'idle'}
                              className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs transition-all
                                ${isCalling
                                  ? 'border-cyan-500/30 bg-cyan-500/5 text-cyan-400'
                                  : 'border-slate-700 bg-slate-800/40 text-slate-300 hover:border-cyan-500/30 hover:bg-cyan-500/5 hover:text-cyan-400'
                                }
                                disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              <div className="flex items-center gap-2">
                                <Zap size={14} />
                                <span className="font-semibold">{api.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-slate-500">${api.price_per_call}</span>
                                <ArrowRight size={12} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Simulation log */}
                    {simLog.length > 0 && (
                      <div className="bg-[#0d1117] rounded-xl border border-slate-700 p-3 max-h-48 overflow-auto">
                        {simLog.map((line, i) => (
                          <div key={i} className="text-[10px] font-mono leading-relaxed flex items-start gap-1.5">
                            {line.includes('✓') || line.includes('200') ? (
                              <CheckCircle2 size={10} className="text-emerald-400 shrink-0 mt-0.5" />
                            ) : line.includes('402') || line.includes('Insufficient') ? (
                              <XCircle size={10} className="text-amber-400 shrink-0 mt-0.5" />
                            ) : (
                              <Clock size={10} className="text-slate-500 shrink-0 mt-0.5" />
                            )}
                            <span className={line.includes('✓') || line.includes('200') ? 'text-emerald-300' : line.includes('402') ? 'text-amber-300' : 'text-slate-400'}>
                              {line}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Phase indicator */}
                    {simPhase !== 'idle' && (
                      <div className="flex items-center gap-2">
                        <div className={`h-1.5 rounded-full flex-1 overflow-hidden bg-slate-800`}>
                          <div
                            className={`h-full rounded-full transition-all duration-500
                              ${simPhase === 'requesting' ? 'w-1/4 bg-cyan-500' : ''}
                              ${simPhase === 'paying' ? 'w-1/2 bg-amber-500' : ''}
                              ${simPhase === 'verifying' ? 'w-3/4 bg-green-500' : ''}
                              ${simPhase === 'complete' ? 'w-full bg-emerald-500' : ''}
                              ${simPhase === 'failed' ? 'w-full bg-red-500' : ''}
                            `}
                          />
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono shrink-0">
                          {simPhase === 'requesting' && 'REQUESTING...'}
                          {simPhase === 'paying' && 'PAYING...'}
                          {simPhase === 'verifying' && 'VERIFYING...'}
                          {simPhase === 'complete' && 'COMPLETE'}
                          {simPhase === 'failed' && 'FAILED'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick add another agent */}
                <AgentIntegrationForm userId={userId} onAgentCreated={onAgentCreated} />
              </div>
            </div>

            {/* Transaction feed */}
            <TransactionFeed agentId={selectedAgent.id} apiMap={apiMap} />
          </div>
        )}
      </div>
    </section>
  );
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
