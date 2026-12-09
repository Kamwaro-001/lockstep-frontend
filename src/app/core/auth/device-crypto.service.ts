import { Injectable, signal } from '@angular/core';

const DEVICE_ID_KEY = 'lockstep_device_id';
const DEVICE_SECRET_KEY = 'lockstep_device_hmac_secret';

@Injectable({ providedIn: 'root' })
export class DeviceCryptoService {
  readonly deviceId = signal<string>(this.getOrCreateDeviceId());
  readonly fingerprint = signal<string>('Initializing...');

  constructor() {
    void this.computeFingerprint();
  }

  private getOrCreateDeviceId(): string {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `dev_${crypto.randomUUID()}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  }

  private async getOrCreateSigningKey(): Promise<CryptoKey> {
    let rawHex = localStorage.getItem(DEVICE_SECRET_KEY);
    if (!rawHex) {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      rawHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(DEVICE_SECRET_KEY, rawHex);
    }

    return crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(rawHex),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
  }

  async getDeviceKey(): Promise<string> {
    if (!localStorage.getItem(DEVICE_SECRET_KEY)) {
      await this.getOrCreateSigningKey();
    }
    return localStorage.getItem(DEVICE_SECRET_KEY)!;
  }

  async getDeviceFingerprint(): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.deviceId()));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  deviceName(): string {
    return navigator.platform || 'Web browser';
  }

  async signRequest(method: string, path: string, timestamp: string): Promise<string> {
    const key = await this.getOrCreateSigningKey();
    const canonical = `${method.toUpperCase()}:${path}:${timestamp}`;
    const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(canonical));
    return Array.from(new Uint8Array(sigBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  private async computeFingerprint(): Promise<void> {
    const hex = await this.getDeviceFingerprint();
    this.fingerprint.set(`SHA256: ${hex.slice(0, 6)}..${hex.slice(-4)}`);
  }
}
