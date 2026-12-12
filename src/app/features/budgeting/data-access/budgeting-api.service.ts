import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface TagRecord {
  id: string;
  user_id: string;
  name: string;
  color_hex: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTagPayload {
  name: string;
  color_hex?: string;
}

export interface BudgetAlertRecord {
  id: string;
  budget_id: string;
  threshold_percent: number;
  spent_minor_at_trigger: number;
  triggered_by_transaction_id: string | null;
  triggered_at: string;
}

export interface BudgetRecord {
  id: string;
  user_id: string;
  category_code: string | null;
  tag_id: string | null;
  tag_name: string | null;
  period_month: string;
  limit_minor: number;
  spent_minor: number;
  remaining_minor: number;
  percent_used: number;
  currency: 'KES' | 'USD';
  alert_thresholds: number[];
  triggered_alerts: BudgetAlertRecord[];
  created_at: string;
  updated_at: string;
}

export interface CreateBudgetPayload {
  category_code?: string;
  tag_id?: string;
  period_month: string;
  limit_minor: number;
  currency: 'KES' | 'USD';
  alert_thresholds?: number[];
}

@Injectable({ providedIn: 'root' })
export class BudgetingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/v1';

  // --- Tags ---

  listTags(): Observable<{ items: TagRecord[] }> {
    return this.http.get<{ items: TagRecord[] }>(`${this.baseUrl}/tags`);
  }

  createTag(payload: CreateTagPayload, idempotencyKey: string): Observable<TagRecord> {
    return this.http.post<TagRecord>(`${this.baseUrl}/tags`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  deleteTag(tagId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/tags/${tagId}`);
  }

  // --- Transaction Tagging ---

  listTransactionTags(transactionId: string): Observable<{ tags: TagRecord[] }> {
    return this.http.get<{ tags: TagRecord[] }>(`${this.baseUrl}/transfers/${transactionId}/tags`);
  }

  attachTransactionTags(
    transactionId: string,
    tagIds: string[],
    idempotencyKey: string,
  ): Observable<{ tags: TagRecord[] }> {
    return this.http.post<{ tags: TagRecord[] }>(
      `${this.baseUrl}/transfers/${transactionId}/tags`,
      { tag_ids: tagIds },
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  detachTransactionTag(transactionId: string, tagId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/transfers/${transactionId}/tags/${tagId}`);
  }

  // --- Monthly Budgets ---

  listBudgets(periodMonth?: string): Observable<{ items: BudgetRecord[] }> {
    let params = new HttpParams();
    if (periodMonth) {
      params = params.set('period', periodMonth);
    }
    return this.http.get<{ items: BudgetRecord[] }>(`${this.baseUrl}/budgets`, { params });
  }

  getBudget(budgetId: string): Observable<BudgetRecord> {
    return this.http.get<BudgetRecord>(`${this.baseUrl}/budgets/${budgetId}`);
  }

  createBudget(payload: CreateBudgetPayload, idempotencyKey: string): Observable<BudgetRecord> {
    return this.http.post<BudgetRecord>(`${this.baseUrl}/budgets`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  deleteBudget(budgetId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/budgets/${budgetId}`);
  }
}
