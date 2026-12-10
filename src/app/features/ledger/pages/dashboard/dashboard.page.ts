import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLink2, lucideLogOut, lucidePlus, lucideShieldCheck } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { AuthStore } from '@core/auth/auth.store';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';
import {
  AccountCardComponent,
  WalletAccount,
} from '../../components/account-card/account-card.component';
import {
  CreateAccountModalComponent,
  CreateAccountPayload,
} from '../../components/create-account-modal/create-account-modal.component';
import {
  LedgerHistoryItem,
  LedgerHistoryTableComponent,
} from '../../components/ledger-history-table/ledger-history-table.component';
import { NetWorthCardComponent } from '../../components/net-worth-card/net-worth-card.component';
import {
  ReverseTxModalComponent,
  ReverseTxSubmission,
} from '../../components/reverse-tx-modal/reverse-tx-modal.component';
import {
  TransferComposerComponent,
  TransferSubmission,
} from '../../components/transfer-composer/transfer-composer.component';
import { LedgerApiService } from '../../data-access/ledger-api.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    NgIcon,
    RouterLink,
    HlmBadgeImports,
    HlmButtonImports,
    NetWorthCardComponent,
    AccountCardComponent,
    CreateAccountModalComponent,
    TransferComposerComponent,
    LedgerHistoryTableComponent,
    ReverseTxModalComponent,
  ],
  providers: [provideIcons({ lucideLink2, lucideShieldCheck, lucidePlus, lucideLogOut })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Top Shell Header -->
      <header
        class="border-b border-jungle-700/70 bg-jungle-900/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3">
          <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
          <span class="font-semibold tracking-wide text-sm">LOCKSTEP WALLET ENGINE</span>
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 text-mint-300 text-xs"
          >
            Slice 2 Ledger · Double-Entry Statement
          </span>
        </div>

        <div class="flex items-center gap-3">
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300 gap-1.5"
          >
            <ng-icon name="lucideShieldCheck" class="text-canopy-400" />
            {{ cryptoService.fingerprint() }}
          </span>

          @if (authStore.handle()) {
            <span class="font-mono text-xs text-mist-400">&#64;{{ authStore.handle() }}</span>
          }

          <a
            routerLink="/wallet/links"
            hlmBtn
            size="sm"
            variant="outline"
            class="h-8 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mint-300 text-xs gap-1.5"
          >
            <ng-icon name="lucideLink2" class="text-xs" />
            Payment Links
          </a>

          <button
            hlmBtn
            type="button"
            size="sm"
            variant="outline"
            (click)="logout()"
            class="h-8 border-jungle-700 bg-jungle-850 text-mist-100 hover:bg-jungle-800 text-xs gap-1.5"
          >
            <ng-icon name="lucideLogOut" class="text-xs" />
            Sign Out
          </button>
        </div>
      </header>

      <!-- Main Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        @if (bannerError()) {
          <div
            class="rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-2.5 text-xs text-red-300 flex items-center justify-between"
          >
            <span>{{ bannerError() }}</span>
            <button type="button" (click)="bannerError.set(null)" class="underline ml-4">
              Dismiss
            </button>
          </div>
        }

        <!-- Upper 2-Column Split: Net Worth + Accounts (Left) | Transfer Composer (Right) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-6 space-y-5">
            <app-net-worth-card
              [totalMinor]="netWorthMinor()"
              [currency]="primaryCurrency()"
              [secondarySubtitle]="secondaryCurrencySummary()"
            />

            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-semibold uppercase tracking-wider text-mist-400">
                  Chart of Accounts ({{ accounts().length }})
                </h2>
                <span class="text-[11px] text-mist-600">Select an account to filter ledger</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                @for (acc of accounts(); track acc.id) {
                  <app-account-card
                    [account]="acc"
                    [selectedState]="selectedAccountId() === acc.id"
                    (selected)="onSelectAccount($event)"
                  />
                }

                <!-- + Open Account / Vault Trigger Card -->
                <button
                  type="button"
                  (click)="createModalOpen.set(true)"
                  class="min-h-[124px] rounded-xl border border-dashed border-jungle-600 bg-jungle-900/40 hover:bg-jungle-850/60 hover:border-canopy-400/70 p-4 flex flex-col items-center justify-center gap-2 text-mist-400 hover:text-mint-300 transition-colors cursor-pointer"
                >
                  <div
                    class="h-8 w-8 rounded-full bg-jungle-850 border border-jungle-700 flex items-center justify-center"
                  >
                    <ng-icon name="lucidePlus" />
                  </div>
                  <span class="text-xs font-medium">+ Open Account / Vault</span>
                </button>
              </div>
            </div>
          </div>

          <div class="lg:col-span-6">
            <app-transfer-composer
              [accounts]="accounts()"
              [submitting]="transferSubmitting()"
              (submitted)="onTransferSubmitted($event)"
            />
          </div>
        </div>

        <!-- Bottom Full-Width Double-Entry Ledger Table -->
        <app-ledger-history-table
          [items]="historyItems()"
          [activeAccountName]="activeAccountName()"
          [loading]="historyLoading()"
          [pageNumber]="offsetStack().length + 1"
          [hasPrevCursor]="offsetStack().length > 0"
          [hasNextCursor]="nextOffset() !== null"
          (prevPage)="onPrevPage()"
          (nextPage)="onNextPage()"
          (reverseRequested)="onReverseRequested($event)"
        />
      </main>

      <!-- Modals -->
      <app-create-account-modal
        [(open)]="createModalOpen"
        [submitting]="creatingAccount()"
        (submitted)="onCreateAccount($event)"
      />

      <app-reverse-tx-modal
        [(open)]="reverseModalOpen"
        [transaction]="txToReverse()"
        [submitting]="reversingTx()"
        (confirmed)="onConfirmReversal($event)"
      />
    </div>
  `,
})
export class DashboardPage implements OnInit {
  private readonly ledgerApi = inject(LedgerApiService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);
  protected readonly cryptoService = inject(DeviceCryptoService);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly selectedAccountId = signal<string>('');
  readonly historyItems = signal<LedgerHistoryItem[]>([]);
  readonly historyLoading = signal(false);

  private readonly historyPageSize = 20;
  readonly currentOffset = signal(0);
  readonly nextOffset = signal<number | null>(null);
  readonly offsetStack = signal<number[]>([]);

  // Modal & submission states
  readonly createModalOpen = signal(false);
  readonly creatingAccount = signal(false);
  readonly transferSubmitting = signal(false);
  readonly reverseModalOpen = signal(false);
  readonly reversingTx = signal(false);
  readonly txToReverse = signal<LedgerHistoryItem | null>(null);
  readonly bannerError = signal<string | null>(null);

  readonly primaryCurrency = computed<'KES' | 'USD'>(() => {
    const main = this.accounts().find((a) => a.type === 'MAIN');
    return main?.currency ?? 'KES';
  });

  readonly netWorthMinor = computed(() => {
    const primary = this.primaryCurrency();
    return this.accounts()
      .filter((a) => a.currency === primary && a.type !== 'EXTERNAL')
      .reduce((sum, a) => sum + a.balance_minor, 0);
  });

  readonly secondaryCurrencySummary = computed(() => {
    const primary = this.primaryCurrency();
    const other = primary === 'KES' ? 'USD' : 'KES';
    const otherSum = this.accounts()
      .filter((a) => a.currency === other && a.type !== 'EXTERNAL')
      .reduce((sum, a) => sum + a.balance_minor, 0);
    if (!otherSum) return null;
    const major = Math.floor(otherSum / 100).toLocaleString('en-US');
    const cents = (otherSum % 100).toString().padStart(2, '0');
    return `+ ${other} ${major}.${cents} in secondary currency accounts`;
  });

  readonly activeAccountName = computed(() => {
    const acc = this.accounts().find((a) => a.id === this.selectedAccountId());
    return acc ? `${acc.name} (${acc.id})` : 'MAIN WALLET';
  });

  ngOnInit(): void {
    this.loadAccounts();
  }

  loadAccounts(): void {
    this.ledgerApi.getAccounts().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.accounts ?? []);
        this.accounts.set(list);
        if (list.length > 0 && !this.selectedAccountId()) {
          const main = list.find((a) => a.type === 'MAIN') ?? list[0];
          this.selectedAccountId.set(main.id);
          this.loadHistory(main.id, 0);
        } else if (this.selectedAccountId()) {
          this.loadHistory(this.selectedAccountId(), this.currentOffset());
        }
      },
      error: (err) => {
        this.bannerError.set(
          err?.error?.message ?? err?.error?.detail ?? 'Failed to load accounts.',
        );
      },
    });
  }

  loadHistory(accountId: string, offset: number): void {
    const account = this.accounts().find((item) => item.id === accountId);
    if (!account) {
      this.historyItems.set([]);
      this.historyLoading.set(false);
      this.bannerError.set('Cannot load ledger history: the selected account was not found.');
      return;
    }

    this.historyLoading.set(true);
    this.ledgerApi
      .getAccountHistory(accountId, account.currency, offset, this.historyPageSize)
      .subscribe({
        next: (res) => {
          this.historyItems.set(res.items ?? []);
          this.nextOffset.set(
            res.items?.length === this.historyPageSize ? offset + this.historyPageSize : null,
          );
          this.historyLoading.set(false);
        },
        error: (err) => {
          this.historyLoading.set(false);
          this.bannerError.set(
            err?.error?.message ?? err?.error?.detail ?? 'Failed to load ledger history.',
          );
        },
      });
  }

  onSelectAccount(account: WalletAccount): void {
    this.selectedAccountId.set(account.id);
    this.offsetStack.set([]);
    this.currentOffset.set(0);
    this.loadHistory(account.id, 0);
  }

  onNextPage(): void {
    const next = this.nextOffset();
    if (next === null || !this.selectedAccountId()) return;
    this.offsetStack.update((stack) => [...stack, this.currentOffset()]);
    this.currentOffset.set(next);
    this.loadHistory(this.selectedAccountId(), next);
  }

  onPrevPage(): void {
    const stack = this.offsetStack();
    if (stack.length === 0 || !this.selectedAccountId()) return;
    const prev = stack[stack.length - 1];
    this.offsetStack.set(stack.slice(0, -1));
    this.currentOffset.set(prev);
    this.loadHistory(this.selectedAccountId(), prev);
  }

  onCreateAccount(payload: CreateAccountPayload): void {
    this.creatingAccount.set(true);
    this.ledgerApi.createAccount(payload).subscribe({
      next: () => {
        this.creatingAccount.set(false);
        this.createModalOpen.set(false);
        this.loadAccounts();
      },
      error: (err) => {
        this.creatingAccount.set(false);
        this.bannerError.set(
          err?.error?.message ?? err?.error?.detail ?? 'Could not create account.',
        );
      },
    });
  }

  onTransferSubmitted(submission: TransferSubmission): void {
    this.transferSubmitting.set(true);
    this.bannerError.set(null);
    this.ledgerApi.executeTransfer(submission).subscribe({
      next: () => {
        this.transferSubmitting.set(false);
        this.offsetStack.set([]);
        this.currentOffset.set(0);
        this.loadAccounts();
      },
      error: (err) => {
        this.transferSubmitting.set(false);
        this.bannerError.set(
          err?.error?.message ?? err?.error?.detail ?? 'Transfer rejected by ledger.',
        );
      },
    });
  }

  onReverseRequested(item: LedgerHistoryItem): void {
    this.txToReverse.set(item);
    this.reverseModalOpen.set(true);
  }

  onConfirmReversal(submission: ReverseTxSubmission): void {
    this.reversingTx.set(true);
    this.bannerError.set(null);
    this.ledgerApi.reverseTransaction(submission).subscribe({
      next: () => {
        this.reversingTx.set(false);
        this.reverseModalOpen.set(false);
        this.txToReverse.set(null);
        this.loadAccounts();
      },
      error: (err) => {
        this.reversingTx.set(false);
        this.bannerError.set(
          err?.error?.message ?? err?.error?.detail ?? 'Transaction reversal failed.',
        );
      },
    });
  }

  logout(): void {
    this.authStore.clearSession();
    void this.router.navigate(['/auth/login']);
  }
}
