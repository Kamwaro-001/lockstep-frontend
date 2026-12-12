import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type ScheduleStatus = 'ACTIVE' | 'PAUSED' | 'CANCELED';

export interface ScheduledTransferRecord {
  id: string;
  user_id: string;
  source_account_id: string;
  destination_account_id: string | null;
  destination_handle: string | null;
  destination_category_code: string | null;
  amount_minor: number;
  currency: 'KES' | 'USD';
  reference: string | null;
  interval_seconds: number;
  cron_expr: string | null;
  status: ScheduleStatus;
  next_run_at: string;
  last_run_at: string | null;
  last_transaction_id: string | null;
  failure_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSchedulePayload {
  source_account_id: string;
  destination_account_id?: string;
  destination_handle?: string;
  destination_category_code?: string;
  amount_minor: number;
  currency: 'KES' | 'USD';
  interval_seconds: number;
  next_run_at: string;
  reference?: string;
  cron_expr?: string;
}

export type WebhookEventType =
  | '*'
  | 'transfer.settled'
  | 'transfer.reversed'
  | 'link.paid'
  | 'budget.exceeded'
  | 'iou.settled'
  | 'transfer.posted'
  | 'income.posted'
  | 'expense.posted';

export interface WebhookEndpointRecord {
  id: string;
  user_id: string;
  target_url: string;
  events: string[];
  is_active: boolean;
  signing_secret?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateWebhookPayload {
  target_url: string;
  events: WebhookEventType[];
}

export interface WebhookDeliveryRecord {
  id: string;
  webhook_id: string;
  outbox_event_id: string | null;
  event_type: string;
  response_status: number | null;
  response_body: string | null;
  delivered_at: string | null;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class AutomationApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/v1';

  // --- Scheduled Transfers ---

  listSchedules(): Observable<{ schedules: ScheduledTransferRecord[] }> {
    return this.http.get<{ schedules: ScheduledTransferRecord[] }>(`${this.baseUrl}/schedules`);
  }

  createSchedule(
    payload: CreateSchedulePayload,
    idempotencyKey: string,
  ): Observable<ScheduledTransferRecord> {
    return this.http.post<ScheduledTransferRecord>(`${this.baseUrl}/schedules`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  cancelSchedule(scheduleId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/schedules/${scheduleId}`);
  }

  // --- Developer Webhooks ---

  listWebhooks(): Observable<{ webhooks: WebhookEndpointRecord[] }> {
    return this.http.get<{ webhooks: WebhookEndpointRecord[] }>(`${this.baseUrl}/webhooks`);
  }

  createWebhook(
    payload: CreateWebhookPayload,
    idempotencyKey: string,
  ): Observable<WebhookEndpointRecord> {
    return this.http.post<WebhookEndpointRecord>(`${this.baseUrl}/webhooks`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  deleteWebhook(webhookId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/webhooks/${webhookId}`);
  }

  listWebhookDeliveries(webhookId: string): Observable<{ deliveries: WebhookDeliveryRecord[] }> {
    return this.http.get<{ deliveries: WebhookDeliveryRecord[] }>(
      `${this.baseUrl}/webhooks/${webhookId}/deliveries`,
    );
  }
}
