import type { IncomingMessage, ServerResponse } from 'node:http';

export type LiveFeedEventType =
  | 'connected'
  | 'announcement'
  | 'result'
  | 'leaderboard'
  | 'gallery'
  | 'feedback'
  | 'registration'
  | 'team';

const sseClients = new Set<ServerResponse>();
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

function ensureHeartbeatStarted(): void {
  if (heartbeatTimer) return;
  heartbeatTimer = setInterval(() => {
    for (const client of sseClients) {
      if (client.writableEnded) {
        sseClients.delete(client);
        continue;
      }
      try {
        client.write(': keepalive\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
    if (sseClients.size === 0 && heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }, 25_000);
  heartbeatTimer.unref();
}

export function registerLiveStreamClient(req: IncomingMessage, res: ServerResponse): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  sseClients.add(res);
  ensureHeartbeatStarted();

  const initialPayload = JSON.stringify({
    type: 'connected',
    timestamp: new Date().toISOString(),
  });
  res.write(`event: connected\ndata: ${initialPayload}\n\n`);

  const cleanup = () => {
    sseClients.delete(res);
    if (sseClients.size === 0 && heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  };

  req.on('close', cleanup);
  res.on('close', cleanup);
}

export function broadcastLiveEvent(
  type: Exclude<LiveFeedEventType, 'connected'>,
  payload: Record<string, unknown>
): void {
  if (sseClients.size === 0) return;

  const data = JSON.stringify({
    type,
    timestamp: new Date().toISOString(),
    ...payload,
  });
  const chunk = `event: ${type}\ndata: ${data}\n\n`;

  for (const client of sseClients) {
    if (client.writableEnded) {
      sseClients.delete(client);
      continue;
    }
    try {
      client.write(chunk);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function closeAllLiveStreams(): void {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  for (const client of sseClients) {
    try {
      client.end();
    } catch {
      // Ignore already ended client stream
    }
  }
  sseClients.clear();
}
