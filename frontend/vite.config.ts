import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn } from 'child_process';

const processes = {
  dummy: null as any,
  proxy: null as any,
  agent: null as any,
};

const logs: string[] = [];
let clients: any[] = [];

function broadcastLog(target: string, text: string) {
  const msg = JSON.stringify({ target, text });
  logs.push(msg);
  clients.forEach(client => client.write(`data: ${msg}\n\n`));
}

function TerminalRunnerPlugin() {
  return {
    name: 'terminal-runner',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        if (req.url === '/api/logs') {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          });
          clients.push(res);
          logs.forEach(msg => res.write(`data: ${msg}\n\n`));
          req.on('close', () => {
            clients = clients.filter(c => c !== res);
          });
          return;
        }

        if (req.url === '/api/run-dummy' && req.method === 'POST') {
          if (!processes.dummy) {
            broadcastLog('dummy', 'Starting Dummy Server on port 9000...\n');
            processes.dummy = spawn('python3', ['-m', 'http.server', '9000'], { cwd: '../dummy_api' });
            processes.dummy.stdout.on('data', (d: any) => broadcastLog('dummy', d.toString()));
            processes.dummy.stderr.on('data', (d: any) => broadcastLog('dummy', d.toString()));
          } else {
            broadcastLog('dummy', 'Dummy server is already running.\n');
          }
          res.end(JSON.stringify({ status: 'ok' }));
          return;
        }

        if (req.url === '/api/run-proxy' && req.method === 'POST') {
          if (!processes.proxy) {
            broadcastLog('proxy', 'Starting Rust Proxy...\n');
            processes.proxy = spawn('cargo', ['run'], { cwd: '../proxy' });
            processes.proxy.stdout.on('data', (d: any) => broadcastLog('proxy', d.toString()));
            processes.proxy.stderr.on('data', (d: any) => broadcastLog('proxy', d.toString()));
          } else {
            broadcastLog('proxy', 'Proxy is already running.\n');
          }
          res.end(JSON.stringify({ status: 'ok' }));
          return;
        }

        if (req.url === '/api/run-agent' && req.method === 'POST') {
          let bodyData = '';
          req.on('data', (chunk: any) => { bodyData += chunk.toString(); });
          req.on('end', () => {
            let body: Record<string, string> = {};
            try { body = JSON.parse(bodyData); } catch (e) {}

            res.writeHead(200, {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache, no-transform',
              'Connection': 'keep-alive',
            });

            const send = (type: string, text: string) => {
              const payload = JSON.stringify({ type, text, ts: Date.now() });
              res.write(`data: ${payload}\n\n`);
            };

            const agentDir = '../agent';
            send('system', `Spawning agent in ${agentDir}`);
            send('system', 'Running: node index.js');

            const child = spawn('node', ['index.js'], {
              cwd: agentDir,
              env: {
                ...process.env,
                ...(body.endpoint ? { PAYGATE_ENDPOINT: body.endpoint } : {}),
                ...(body.amount ? { PAYGATE_AMOUNT: body.amount } : {}),
                ...(body.merchant ? { PAYGATE_MERCHANT: body.merchant } : {}),
                ...(body.currency ? { PAYGATE_CURRENCY: body.currency } : {}),
                ...(body.network ? { PAYGATE_NETWORK: body.network } : {}),
              },
            });

            child.stdout.on('data', (chunk: any) => {
              const lines = chunk.toString().split('\n').filter(Boolean);
              lines.forEach((line: string) => send('agent', line));
            });

            child.stderr.on('data', (chunk: any) => {
              const lines = chunk.toString().split('\n').filter(Boolean);
              lines.forEach((line: string) => send('agent_err', line));
            });

            child.on('close', (code: number | null) => {
              send('system', `Agent process exited with code ${code ?? 0}`);
              send('done', code === 0 ? 'success' : 'error');
              res.end();
            });

            child.on('error', (err: any) => {
              send('system', `Failed to start agent: ${err.message}`);
              send('done', 'error');
              res.end();
            });
          });
          return;
        }

        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), TerminalRunnerPlugin()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
});
