import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface SavingsGoalRecord {
  id: string;
  user_id?: string;
  vault_account_id: string;
  name: string;
  target_minor: number;
  saved_minor: number;
  remaining_minor: number;
  percent_complete: number;
  currency: 'KES' | 'USD';
  status: GoalStatus;
  target_date: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface CreateGoalPayload {
  name: string;
  target_minor: number;
  currency: 'KES' | 'USD';
  target_date?: string;
}

export interface GoalContributePayload {
  amount_minor: number;
  source_account_id?: string;
}

export interface GoalWithdrawPayload {
  amount_minor: number;
  destination_account_id?: string;
}

@Injectable({ providedIn: 'root' })
export class GoalsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/v1';

  listGoals(
    status?: GoalStatus,
  ): Observable<{ items?: SavingsGoalRecord[]; goals?: SavingsGoalRecord[] }> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<{ items?: SavingsGoalRecord[]; goals?: SavingsGoalRecord[] }>(
      `${this.baseUrl}/goals`,
      { params },
    );
  }

  getGoal(goalId: string): Observable<SavingsGoalRecord> {
    return this.http.get<SavingsGoalRecord>(`${this.baseUrl}/goals/${goalId}`);
  }

  createGoal(payload: CreateGoalPayload, idempotencyKey: string): Observable<SavingsGoalRecord> {
    return this.http.post<SavingsGoalRecord>(`${this.baseUrl}/goals`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  contribute(
    goalId: string,
    payload: GoalContributePayload,
    pin: string,
    idempotencyKey: string,
  ): Observable<SavingsGoalRecord> {
    return this.http.post<SavingsGoalRecord>(
      `${this.baseUrl}/goals/${goalId}/contribute`,
      payload,
      {
        headers: new HttpHeaders({
          'Idempotency-Key': idempotencyKey,
          'X-Transaction-Pin': pin,
        }),
      },
    );
  }

  withdraw(
    goalId: string,
    payload: GoalWithdrawPayload,
    pin: string,
    idempotencyKey: string,
  ): Observable<SavingsGoalRecord> {
    return this.http.post<SavingsGoalRecord>(`${this.baseUrl}/goals/${goalId}/withdraw`, payload, {
      headers: new HttpHeaders({
        'Idempotency-Key': idempotencyKey,
        'X-Transaction-Pin': pin,
      }),
    });
  }

  cancelGoal(goalId: string, idempotencyKey: string): Observable<SavingsGoalRecord> {
    return this.http.post<SavingsGoalRecord>(`${this.baseUrl}/goals/${goalId}/cancel`, null, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }
}
