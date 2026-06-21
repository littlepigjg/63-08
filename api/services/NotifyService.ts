import type { Response } from 'express';
import type { ChangeType, SSEConfigChangeEvent, SSEConnectedEvent, SSERefreshEvent } from '../../shared/types.js';

interface SSEClient {
  id: string;
  res: Response;
  connectedAt: string;
}

type SSEEventData = SSEConfigChangeEvent | SSEConnectedEvent | SSERefreshEvent;

export class NotifyService {
  private clients: Map<string, SSEClient> = new Map();

  addClient(id: string, res: Response): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    const connectedEvent: SSEConnectedEvent = {
      type: 'connected',
      timestamp: new Date().toISOString(),
    };
    res.write(`data: ${JSON.stringify(connectedEvent)}\n\n`);
    this.clients.set(id, { id, res, connectedAt: new Date().toISOString() });
    res.on('close', () => {
      this.clients.delete(id);
    });
  }

  notifyConfigChange(
    project: string,
    environment: string,
    key: string,
    changeType: ChangeType,
  ): void {
    const event: SSEConfigChangeEvent = {
      type: 'config_changed',
      changeType,
      project,
      environment,
      key,
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }

  notifyRefresh(targetClientId?: string): void {
    const event: SSERefreshEvent = {
      type: 'refresh',
      targetClient: targetClientId || 'all',
      timestamp: new Date().toISOString(),
    };
    const message = `data: ${JSON.stringify(event)}\n\n`;
    for (const [id, client] of this.clients) {
      if (!targetClientId || targetClientId === id || targetClientId === 'all') {
        try {
          client.res.write(message);
        } catch {
          this.clients.delete(id);
        }
      }
    }
  }

  private broadcast(event: SSEEventData): void {
    const message = `data: ${JSON.stringify(event)}\n\n`;
    for (const [, client] of this.clients) {
      try {
        client.res.write(message);
      } catch {
        this.clients.delete(client.id);
      }
    }
  }

  getConnectedClients(): Array<{ id: string; connectedAt: string }> {
    return Array.from(this.clients.values()).map((c) => ({
      id: c.id,
      connectedAt: c.connectedAt,
    }));
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

export const notifyService = new NotifyService();
