import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthSessionService } from '@core/auth/auth-session.service';
import { AuthStore } from '@core/auth/auth.store';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';

export type StreamConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING';

export interface LiveStreamEvent {
  id: string;
  event: string;
  data: Record<string, unknown>;
  receivedAt: string;
}

@Injectable({ providedIn: 'root' })
export class LiveStreamService implements OnDestroy {
  private readonly authStore = inject(AuthStore);
  private readonly authSession = inject(AuthSessionService);
  private readonly cryptoService = inject(DeviceCryptoService);

  readonly connectionState = signal<StreamConnectionState>('DISCONNECTED');
  readonly events = signal<LiveStreamEvent[]>([]);
  readonly latestEvent = signal<LiveStreamEvent | null>(null);

  private abortController: AbortController | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelayMs = 2000;
  private manuallyStopped = false;

  connect(): void {
    if (!this.authStore.isAuthenticated()) return;
    if (this.connectionState() === 'CONNECTING' || this.connectionState() === 'CONNECTED') return;

    this.manuallyStopped = false;
    void this.openStream();
  }

  disconnect(): void {
    this.manuallyStopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.abortController?.abort();
    this.abortController = null;
    this.connectionState.set('DISCONNECTED');
  }

  clearEvents(): void {
    this.events.set([]);
    this.latestEvent.set(null);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  private async openStream(): Promise<void> {
    const token = this.authStore.accessToken();
    if (!token || this.manuallyStopped) {
      this.connectionState.set('DISCONNECTED');
      return;
    }

    this.connectionState.set(
      this.connectionState() === 'RECONNECTING' ? 'RECONNECTING' : 'CONNECTING',
    );

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = await this.cryptoService.signRequest('GET', '/v1/stream', timestamp);

    this.abortController = new AbortController();

    try {
      const response = await fetch('/v1/stream', {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
          'X-Timestamp': timestamp,
          'X-Device-Signature': signature,
        },
        signal: this.abortController.signal,
      });

      if (response.status === 401) {
        try {
          await firstValueFrom(this.authSession.refresh());
        } catch (error) {
          this.authSession.handleRefreshFailure(error);
        }

        if (this.authStore.isAuthenticated() && !this.manuallyStopped) {
          this.scheduleReconnect();
        } else {
          this.connectionState.set('DISCONNECTED');
        }
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error(`Stream HTTP ${response.status}`);
      }

      this.connectionState.set('CONNECTED');
      this.retryDelayMs = 2000;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          this.parseFrame(frame);
        }
      }

      if (!this.manuallyStopped) {
        this.scheduleReconnect();
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError' || this.manuallyStopped) {
        return;
      }
      this.scheduleReconnect();
    }
  }

  private parseFrame(rawFrame: string): void {
    const lines = rawFrame.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (!line || line.startsWith(':')) continue; // Ignore : ping heartbeats
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;

    const rawData = dataLines.join('\n');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>;
    } catch {
      parsed = { raw: rawData };
    }

    const entry: LiveStreamEvent = {
      id: crypto.randomUUID(),
      event: eventName,
      data: parsed,
      receivedAt: new Date().toISOString(),
    };

    this.latestEvent.set(entry);
    this.events.update((list) => [entry, ...list].slice(0, 30));
  }

  private scheduleReconnect(): void {
    this.connectionState.set('RECONNECTING');
    const delay = this.retryDelayMs;
    this.retryDelayMs = Math.min(this.retryDelayMs * 2, 30000);

    this.reconnectTimer = setTimeout(() => {
      if (!this.manuallyStopped) {
        void this.openStream();
      }
    }, delay);
  }
}
