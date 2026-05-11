import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { AvailableApi, AgentApiSubscription } from '../lib/types';
import {
  CloudRain, TrendingUp, Brain, Truck, CircleDollarSign, Zap, Sprout, TrainFront,
  Check, Loader2, Globe
} from 'lucide-react';

const ICON_MAP: Record<string, React.ReactNode> = {
  'cloud-rain': <CloudRain size={18} />,
  'trending-up': <TrendingUp size={18} />,
  'brain': <Brain size={18} />,
  'truck': <Truck size={18} />,
  'currency': <CircleDollarSign size={18} />,
  'zap': <Zap size={18} />,
  'sprout': <Sprout size={18} />,
  'train-front': <TrainFront size={18} />,
};

const CATEGORY_COLORS: Record<string, string> = {
  Weather: 'text-sky-400 bg-sky-400/10 border-sky-400/20',
  Finance: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  'AI/NLP': 'text-violet-400 bg-violet-400/10 border-violet-400/20',
  Logistics: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  Energy: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  Agriculture: 'text-green-400 bg-green-400/10 border-green-400/20',
  Transport: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
};

interface Props {
  agentId: string;
  userId: string;
  onSubscribe: (apiId: string) => void;
  onUnsubscribe: (apiId: string) => void;
}

export default function APISelector({ agentId, userId, onSubscribe, onUnsubscribe }: Props) {
  const [apis, setApis] = useState<AvailableApi[]>([]);
  const [subscriptions, setSubscriptions] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);

  useEffect(() => {
    fetchApis();
    fetchSubscriptions();
  }, []);

  const fetchApis = async () => {
    const { data } = await supabase.from('available_apis').select('*').eq('active', true);
    if (data) setApis(data as AvailableApi[]);
    setLoading(false);
  };

  const fetchSubscriptions = async () => {
    const { data } = await supabase
      .from('agent_api_subscriptions')
      .select('api_id')
      .eq('agent_id', agentId);
    if (data) setSubscriptions(new Set(data.map((s: { api_id: string }) => s.api_id)));
  };

  const toggleSubscription = async (apiId: string) => {
    setSubscribing(apiId);
    if (subscriptions.has(apiId)) {
      const { error } = await supabase
        .from('agent_api_subscriptions')
        .delete()
        .eq('agent_id', agentId)
        .eq('api_id', apiId);
      if (!error) {
        setSubscriptions(prev => { const n = new Set(prev); n.delete(apiId); return n; });
        onUnsubscribe(apiId);
      }
    } else {
      const { error } = await supabase
        .from('agent_api_subscriptions')
        .insert({ agent_id: agentId, api_id: apiId });
      if (!error) {
        setSubscriptions(prev => new Set(prev).add(apiId));
        onSubscribe(apiId);
      }
    }
    setSubscribing(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={20} className="animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white font-semibold text-sm">Available APIs</h3>
        <span className="text-slate-500 text-xs">{apis.length} endpoints</span>
      </div>

      {apis.map(api => {
        const isSubscribed = subscriptions.has(api.id);
        const isBusy = subscribing === api.id;
        const catColor = CATEGORY_COLORS[api.category] || 'text-slate-400 bg-slate-400/10 border-slate-400/20';

        return (
          <div
            key={api.id}
            className={`group p-4 rounded-xl border transition-all duration-200
              ${isSubscribed
                ? 'border-cyan-500/30 bg-cyan-500/5'
                : 'border-slate-700 bg-slate-800/40 hover:border-slate-600 hover:bg-slate-800/70'
              }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className={`p-2 rounded-lg border shrink-0
                  ${isSubscribed ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>
                  {ICON_MAP[api.icon] || <Globe size={18} />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white text-sm font-semibold">{api.name}</span>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${catColor}`}>
                      {api.category}
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs mt-0.5 line-clamp-2">{api.description}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-600">
                    <span className="font-mono">{api.location}</span>
                    <span className="font-mono">{api.endpoint.replace('https://', '').split('/')[0]}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="text-right">
                  <div className="text-cyan-400 text-sm font-bold font-mono">${api.price_per_call}</div>
                  <div className="text-slate-600 text-[10px]">per call</div>
                </div>
                <button
                  onClick={() => toggleSubscription(api.id)}
                  disabled={isBusy}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                    ${isSubscribed
                      ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400'
                      : 'bg-slate-700 border border-slate-600 text-slate-300 hover:bg-cyan-500/10 hover:border-cyan-500/30 hover:text-cyan-400'
                    }`}
                >
                  {isBusy ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : isSubscribed ? (
                    <>
                      <Check size={12} />
                      <span className="group-hover:hidden">Connected</span>
                      <span className="hidden group-hover:inline">Disconnect</span>
                    </>
                  ) : (
                    'Connect'
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
