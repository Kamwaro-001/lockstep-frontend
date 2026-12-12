import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { WalletStatus } from '@shared/components/status-badge/status-badge.component';
import { CreatePaymentLinkPayload } from '../components/create-link-card/create-link-card.component';
import { PaymentLinkRecord } from '../components/payment-links-list/payment-links-list.component';

export interface CreateLinkResponse {
  link_id: string;
  code: string;
  short_url: string;
  status: WalletStatus;
  expires_at: string;
  currency: 'KES' | 'USD';
  amount_minor?: number | null;
}

export interface RevokeLinkResponse {
  link_id: string;
  status: 'REVOKED';
}

export type ListLinksResponse = PaymentLinkRecord[] | { links: PaymentLinkRecord[] };

export interface PayLinkPayload {
  source_account_id: string;
  pin: string;
  amount_minor?: number;
}

export interface PayLinkResponse {
  transaction_id: string;
  link_status: WalletStatus;
  settled_amount_minor: number;
  currency: 'KES' | 'USD';
  remaining_uses: number | null;
}

export interface PublicLinkInfo {
  title?: string;
  status?: WalletStatus;
  currency: 'KES' | 'USD';
  amount_minor?: number | null;
}

@Injectable({ providedIn: 'root' })
export class LinksApiService {
  private readonly http = inject(HttpClient);
  readonly mintedLinks = signal<PaymentLinkRecord[]>([]);

  getLinks(): Observable<PaymentLinkRecord[]> {
    return this.http.get<ListLinksResponse>('/v1/links').pipe(
      map((res) => (Array.isArray(res) ? res : res.links)),
      tap((links) => this.saveLinks(links)),
    );
  }

  getPublicLinkInfo(code: string): Observable<PublicLinkInfo> {
    return this.http.get<PublicLinkInfo>(`/p/${encodeURIComponent(code)}/info`);
  }

  createLink(
    payload: CreatePaymentLinkPayload,
    idempotencyKey: string,
  ): Observable<CreateLinkResponse> {
    return this.http
      .post<CreateLinkResponse>('/v1/links', payload, {
        headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
      })
      .pipe(
        tap((res) => {
          const record: PaymentLinkRecord = {
            ...res,
            title: payload.title,
            max_uses: payload.max_uses ?? null,
          };
          this.saveLinks([record, ...this.mintedLinks()]);
        }),
      );
  }

  revokeLink(linkId: string): Observable<RevokeLinkResponse> {
    return this.http.delete<RevokeLinkResponse>(`/v1/links/${linkId}`).pipe(
      tap(() => {
        this.saveLinks(
          this.mintedLinks().map((item) =>
            item.link_id === linkId ? { ...item, status: 'REVOKED' } : item,
          ),
        );
      }),
    );
  }

  payLink(
    code: string,
    payload: PayLinkPayload,
    idempotencyKey: string,
  ): Observable<PayLinkResponse> {
    return this.http
      .post<PayLinkResponse>(`/p/${encodeURIComponent(code)}/pay`, payload, {
        headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
      })
      .pipe(
        tap((res) => {
          this.saveLinks(
            this.mintedLinks().map((item) =>
              item.code === code ? { ...item, status: res.link_status } : item,
            ),
          );
        }),
      );
  }

  private saveLinks(links: PaymentLinkRecord[]): void {
    this.mintedLinks.set(links);
  }
}
