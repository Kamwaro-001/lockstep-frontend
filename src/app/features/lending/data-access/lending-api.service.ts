import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateIouPayload } from '../components/create-iou-card/create-iou-card.component';
import { IouFilterState, IouRecord, IouStatus } from '../components/iou-list/iou-list.component';
import {
  RepayIouSubmission,
  RepaymentSettlementMode,
} from '../components/repay-iou-modal/repay-iou-modal.component';
import { CreateSplitPayload } from '../components/split-bill-modal/split-bill-modal.component';

export interface IouListResponse {
  items: IouRecord[];
}

export interface IouRepaymentRecord {
  id: string;
  iou_id: string;
  recorded_by_user_id: string;
  amount_minor: number;
  currency: 'KES' | 'USD';
  settlement_mode: RepaymentSettlementMode;
  ledger_transaction_id: string | null;
  external_reference: string | null;
  created_at: string;
}

export interface RepayIouResponse {
  iou_id: string;
  total_minor: number;
  paid_minor: number;
  remaining_minor: number;
  currency: 'KES' | 'USD';
  status: IouStatus;
  repayment: IouRepaymentRecord;
}

export interface CreateSplitResponse {
  split_id: string;
  title: string;
  total_minor: number;
  currency: 'KES' | 'USD';
  paid_from_account_id: string;
  created_at: string;
  generated_ious: IouRecord[];
}

@Injectable({ providedIn: 'root' })
export class LendingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/v1';

  listIous(filters?: IouFilterState): Observable<IouListResponse> {
    let params = new HttpParams();
    if (filters?.status && filters.status !== 'ALL') {
      params = params.set('status', filters.status);
    }
    if (filters?.direction && filters.direction !== 'ALL') {
      params = params.set('direction', filters.direction);
    }
    return this.http.get<IouListResponse>(`${this.baseUrl}/ious`, { params });
  }

  getIou(iouId: string): Observable<IouRecord> {
    return this.http.get<IouRecord>(`${this.baseUrl}/ious/${iouId}`);
  }

  createIou(payload: CreateIouPayload, idempotencyKey: string): Observable<IouRecord> {
    return this.http.post<IouRecord>(`${this.baseUrl}/ious`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  repayIou(submission: RepayIouSubmission): Observable<RepayIouResponse> {
    const headerRecord: Record<string, string> = {
      'Idempotency-Key': submission.idempotencyKey,
    };

    if (submission.pin) {
      headerRecord['X-Transaction-Pin'] = submission.pin;
    }

    return this.http.post<RepayIouResponse>(
      `${this.baseUrl}/ious/${submission.iouId}/repay`,
      submission.payload,
      { headers: new HttpHeaders(headerRecord) },
    );
  }

  writeOffIou(iouId: string, idempotencyKey: string): Observable<IouRecord> {
    return this.http.post<IouRecord>(`${this.baseUrl}/ious/${iouId}/write-off`, null, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  createSplit(
    payload: CreateSplitPayload,
    idempotencyKey: string,
  ): Observable<CreateSplitResponse> {
    return this.http.post<CreateSplitResponse>(`${this.baseUrl}/splits`, payload, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }
}
