'use client';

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
