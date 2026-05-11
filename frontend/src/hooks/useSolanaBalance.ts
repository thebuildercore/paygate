// hooks/useSolanaBalance.ts
// Polls the Solana Devnet RPC every N ms for a USDC SPL token balance.
// Returns { balance, increased } — "increased" flips true the moment
// the balance is higher than it was when polling started.
//
// Usage:
//   const { balance, increased } = useSolanaBalance(walletAddress, { enabled: true });
//
// The wallet address is read from the env var NEXT_PUBLIC_AGENT_WALLET or
// passed directly. If neither is available polling is skipped.

import { useEffect, useRef, useState } from 'react';

const DEVNET_RPC = 'https://api.devnet.solana.com';
const POLL_MS = 4000; // poll every 4 s

// USDC mint on Devnet
const USDC_DEVNET_MINT = 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr';

interface Options {
    enabled: boolean;
    pollInterval?: number;
}

interface BalanceState {
    balance: number | null;   // current USDC balance (UI units, not lamports)
    increased: boolean;        // true once we detect the balance went up
    loading: boolean;
    error: string | null;
}

async function getUSDCBalance(walletAddress: string): Promise<number | null> {
    try {
        // Use getTokenAccountsByOwner to find the USDC token account
        const res = await fetch(DEVNET_RPC, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'getTokenAccountsByOwner',
                params: [
                    walletAddress,
                    { mint: USDC_DEVNET_MINT },
                    { encoding: 'jsonParsed' },
                ],
            }),
        });

        const json = await res.json();
        const accounts = json?.result?.value ?? [];

        if (accounts.length === 0) return 0;

        // Sum across all matching token accounts (normally just one)
        let total = 0;
        for (const acc of accounts) {
            const info = acc?.account?.data?.parsed?.info?.tokenAmount;
            if (info) total += Number(info.uiAmount ?? 0);
        }
        return total;
    } catch {
        return null;
    }
}

export function useSolanaBalance(
    walletAddress?: string,
    options?: Options,
): BalanceState {
    const opts = options || { enabled: true };
    const enabled = opts.enabled ?? true;
    const pollInterval = opts.pollInterval ?? POLL_MS;
    
    // Read from env if not provided
    const targetWallet = walletAddress || (import.meta as any).env?.VITE_AGENT_WALLET || (import.meta as any).env?.NEXT_PUBLIC_AGENT_WALLET || '';
    const [state, setState] = useState<BalanceState>({
        balance: null,
        increased: false,
        loading: false,
        error: null,
    });

    const baselineRef = useRef<number | null>(null); // balance at the time polling started
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!enabled || !targetWallet) return;

        setState(s => ({ ...s, loading: true, increased: false, error: null }));
        baselineRef.current = null;

        const poll = async () => {
            const bal = await getUSDCBalance(targetWallet);

            if (bal === null) {
                setState(s => ({ ...s, loading: false, error: 'RPC error' }));
                return;
            }

            // Record baseline on first successful poll
            if (baselineRef.current === null) {
                baselineRef.current = bal;
            }

            const increased = bal > (baselineRef.current ?? bal);

            setState({ balance: bal, increased, loading: false, error: null });

            // Stop polling once we've detected the increase
            if (increased && timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };

        poll(); // immediate first call
        timerRef.current = setInterval(poll, pollInterval);

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [enabled, targetWallet, pollInterval]);

    return state;
}