import React from 'react';
import Hero from './components/Hero';
import DemoRunner from './components/DemoRunner';
import FlowVisualization from './components/FlowVisualization';
import ArchitectureSection from './components/ArchitectureSection';
import AgentCodeSection from './components/AgentCodeSection';
import DodoSection from './components/DodoSection';
import ComparisonSection from './components/ComparisonSection';
import AgentDashboard from './components/AgentDashboard';
import { Shield } from 'lucide-react';

function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-cyan-400" />
          <span className="text-white font-bold tracking-tight">PayGate</span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          {['Demo', 'Flow', 'Architecture', 'Agent Code', 'Dodo Payments', 'Comparison', 'Dashboard'].map(item => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(' ', '-')}`}
              className="hover:text-white transition-colors"
            >
              {item}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-mono">x402 · Solana · Dodo</span>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="border-t border-slate-800 py-10 px-6 mt-8">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-cyan-400" />
          <span className="text-slate-400 text-sm">PayGate — Autonomous micropayments for AI agents</span>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-600">
          <span>x402 Protocol</span>
          <span>Solana USDC</span>
          <span>Dodo Payments</span>
          <span>Rust Proxy</span>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Nav />
      <main className="pt-14">
        <Hero />
        <div id="demo">
          <DemoRunner />
        </div>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        {/* <div id="flow">
          <FlowVisualization />
        </div> */}

        {/* <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <div id="agent-code">
          <AgentCodeSection />
        </div> */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <div id="dodo-payments">
          <DodoSection />
        </div>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <div id="architecture">
          <ArchitectureSection />
        </div>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <div id="comparison">
          <ComparisonSection />
        </div>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <AgentDashboard />
      </main>
      <Footer />
    </div>
  );
}
