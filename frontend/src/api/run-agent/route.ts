// app/api/run-agent/route.ts
// Spawns `node index.js` inside ../agent, streams stdout+stderr as SSE.
// Also accepts POST with form fields to pass as env vars to the agent process.

import { spawn } from 'child_process';
import * as path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    // Parse optional form fields from the request body
    let body: Record<string, string> = {};
    try {
        body = await req.json();
    } catch {
        // no body is fine — agent uses its own .env
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        start(controller) {
            const send = (type: string, text: string) => {
                const payload = JSON.stringify({ type, text, ts: Date.now() });
                controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
            };

            // Resolve agent folder: frontend/ is our cwd, agent/ is a sibling
            const agentDir = path.resolve(process.cwd(), '..', 'agent');

            send('system', `Spawning agent in ${agentDir}`);
            send('system', 'Running: node index.js');

            const child = spawn('node', ['--no-warnings', 'index.js'], {
                cwd: agentDir,
                env: {
                    ...process.env,
                    // Pass any custom fields from the form as env vars.
                    // The agent can read these via process.env if needed.
                    ...(body.endpoint ? { PAYGATE_ENDPOINT: body.endpoint } : {}),
                    ...(body.amount ? { PAYGATE_AMOUNT: body.amount } : {}),
                    ...(body.merchant ? { PAYGATE_MERCHANT: body.merchant } : {}),
                    ...(body.currency ? { PAYGATE_CURRENCY: body.currency } : {}),
                    ...(body.network ? { PAYGATE_NETWORK: body.network } : {}),
                },
            });

            child.stdout.on('data', (chunk: Buffer) => {
                const lines = chunk.toString().split('\n').filter(Boolean);
                lines.forEach(line => send('agent', line));
            });

            child.stderr.on('data', (chunk: Buffer) => {
                const lines = chunk.toString().split('\n').filter(Boolean);
                lines.forEach(line => send('agent_err', line));
            });

            child.on('close', (code: number | null) => {
                send('system', `Agent process exited with code ${code ?? 0}`);
                send('done', code === 0 ? 'success' : 'error');
                controller.close();
            });

            child.on('error', (err: Error) => {
                send('system', `Failed to start agent: ${err.message}`);
                send('done', 'error');
                controller.close();
            });
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no', // disable nginx buffering if behind a proxy
        },
    });
}

// Health-check — lets the UI verify the API route exists
export async function GET() {
    return Response.json({ ok: true });
}