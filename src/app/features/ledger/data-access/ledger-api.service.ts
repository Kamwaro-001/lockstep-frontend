import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { WalletAccount } from '../components/account-card/account-card.component';
import { CreateAccountPayload } from '../components/create-account-modal/create-account-modal.component';
import { LedgerHistoryItem } from '../components/ledger-history-table/ledger-history-table.component';
import { ReverseTxSubmission } from '../components/reverse-tx-modal/reverse-tx-modal.component';
import { TransferSubmission } from '../components/transfer-composer/transfer-composer.component';

export interface HistoryResponse {
  items: LedgerHistoryItem[];
}

@Injectable({ providedIn: 'root' })
export class LedgerApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/v1';

  getAccounts(): Observable<{ accounts: WalletAccount[] } | WalletAccount[]> {
    return this.http.get<{ accounts: WalletAccount[] } | WalletAccount[]>(
      `${this.baseUrl}/accounts`,
    );
  }

  createAccount(payload: CreateAccountPayload): Observable<WalletAccount> {
    return this.http.post<WalletAccount>(`${this.baseUrl}/accounts`, payload);
  }

  getAccountHistory(accountId: string, offset = 0, limit = 20): Observable<HistoryResponse> {
    const params = new HttpParams().set('limit', limit.toString()).set('offset', offset.toString());
    return this.http.get<HistoryResponse>(`${this.baseUrl}/accounts/${accountId}/entries`, {
      params,
    });
  }

  executeTransfer(submission: TransferSubmission): Observable<unknown> {
    return this.http.post(
      `${this.baseUrl}/transfers`,
      { ...submission.payload, pin: submission.pin },
      {
        headers: new HttpHeaders({ 'Idempotency-Key': submission.idempotencyKey }),
      },
    );
  }

  reverseTransaction(submission: ReverseTxSubmission): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/transfers/${submission.transactionId}/reverse`, {
      pin: submission.pin,
      reason: submission.reason,
    });
  }
}
