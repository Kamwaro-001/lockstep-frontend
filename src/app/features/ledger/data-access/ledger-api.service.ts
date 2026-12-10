import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { WalletAccount } from '../components/account-card/account-card.component';
import { CreateAccountPayload } from '../components/create-account-modal/create-account-modal.component';
import { LedgerHistoryItem } from '../components/ledger-history-table/ledger-history-table.component';
import { ReverseTxSubmission } from '../components/reverse-tx-modal/reverse-tx-modal.component';
import { TransferSubmission } from '../components/transfer-composer/transfer-composer.component';
import { WalletStatus } from '@shared/components/status-badge/status-badge.component';

export interface HistoryResponse {
  items: LedgerHistoryItem[];
}

interface AccountEntry {
  id: string;
  transaction_id?: string;
  created_at: string;
  direction: 'DEBIT' | 'CREDIT';
  amount_minor: number;
  balance_after_minor: number;
  reference?: string | null;
  currency?: WalletAccount['currency'];
  status?: WalletStatus;
  type_label?: string;
  postings?: LedgerHistoryItem['postings'];
}

interface AccountEntriesResponse {
  entries: AccountEntry[];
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

  getAccountHistory(
    accountId: string,
    currency: WalletAccount['currency'],
    offset = 0,
    limit = 20,
  ): Observable<HistoryResponse> {
    const params = new HttpParams().set('limit', limit.toString()).set('offset', offset.toString());
    return this.http
      .get<AccountEntriesResponse>(`${this.baseUrl}/accounts/${accountId}/entries`, { params })
      .pipe(
        map(({ entries }) => ({
          items: entries.map((entry) => ({
            tx_id: entry.transaction_id ?? entry.id,
            created_at: entry.created_at,
            direction: entry.direction,
            type_label: entry.type_label ?? entry.direction,
            note: entry.reference ?? '',
            status: entry.status ?? 'SETTLED',
            amount_minor: entry.amount_minor,
            running_balance_minor: entry.balance_after_minor,
            currency: entry.currency ?? currency,
            postings: entry.postings,
          })),
        })),
      );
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
