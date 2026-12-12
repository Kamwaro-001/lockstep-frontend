import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSplit } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { AuthStore } from '@core/auth/auth.store';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { LedgerApiService } from '@features/ledger/data-access/ledger-api.service';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import {
  CreateIouCardComponent,
  CreateIouPayload,
} from '../../components/create-iou-card/create-iou-card.component';
import {
  IouFilterState,
  IouListComponent,
  IouRecord,
} from '../../components/iou-list/iou-list.component';
import {
  RepayIouModalComponent,
  RepayIouSubmission,
} from '../../components/repay-iou-modal/repay-iou-modal.component';
import {
  CreateSplitPayload,
  SplitBillModalComponent,
} from '../../components/split-bill-modal/split-bill-modal.component';
import { LendingApiService } from '../../data-access/lending-api.service';

@Component({
  selector: 'app-lending-page',
  standalone: true,
  imports: [
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    MinorCurrencyPipe,
    CreateIouCardComponent,
    IouListComponent,
    SplitBillModalComponent,
    RepayIouModalComponent,
  ],
  providers: [provideIcons({ lucideSplit })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-4 pb-24 space-y-6 md:p-6 md:pb-6">
        <div class="flex justify-end">
          <button
            hlmBtn
            type="button"
            (click)="splitModalOpen.set(true)"
            class="min-h-12 bg-canopy-500 text-mist-100"
          >
            <ng-icon name="lucideSplit" />
            Split a Bill
          </button>
        </div>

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

        <!-- Receivable / Payable Summary Strip -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Total Owed to You (Receivable)
              </p>
              <p data-money class="font-mono text-xl font-bold text-canopy-400 mt-1">
                {{ totalReceivableMinor() | minorCurrency: primaryCurrency() }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[11px]"
            >
              LENT
            </span>
          </div>

          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Total You Owe (Payable)
              </p>
              <p data-money class="font-mono text-xl font-bold text-amber-300 mt-1">
                {{ totalPayableMinor() | minorCurrency: primaryCurrency() }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-[#664D22] bg-[#3D2E14] text-[#FBBF24] font-mono text-[11px]"
            >
              BORROWED
            </span>
          </div>
        </div>

        <!-- Two-Column Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-5">
            <app-create-iou-card
              [accounts]="accounts()"
              [submitting]="creatingIou()"
              (submitted)="onCreateIou($event)"
            />
          </div>

          <div class="lg:col-span-7">
            <app-iou-list
              [ious]="ious()"
              [currentUserId]="currentUserId()"
              [loading]="loadingIous()"
              [writingOffId]="writingOffId()"
              [filters]="filters()"
              (filtersChange)="onFiltersChange($event)"
              (repayRequested)="onRepayRequested($event)"
              (writeOffRequested)="onWriteOffIou($event)"
            />
          </div>
        </div>
      </main>

      <!-- Modals -->
      <app-split-bill-modal
        [(open)]="splitModalOpen"
        [accounts]="accounts()"
        [submitting]="creatingSplit()"
        (submitted)="onCreateSplit($event)"
      />

      <app-repay-iou-modal
        [(open)]="repayModalOpen"
        [iou]="iouToRepay()"
        [accounts]="accounts()"
        [submitting]="repayingIou()"
        (confirmed)="onConfirmRepayment($event)"
      />
    </div>
  `,
})
export class LendingPage implements OnInit {
  private readonly ledgerApi = inject(LedgerApiService);
  private readonly lendingApi = inject(LendingApiService);
  protected readonly authStore = inject(AuthStore);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly ious = signal<IouRecord[]>([]);
  readonly filters = signal<IouFilterState>({ status: 'ALL', direction: 'ALL' });

  readonly loadingIous = signal(false);
  readonly creatingIou = signal(false);
  readonly creatingSplit = signal(false);
  readonly repayingIou = signal(false);
  readonly writingOffId = signal<string | null>(null);

  readonly splitModalOpen = signal(false);
  readonly repayModalOpen = signal(false);
  readonly iouToRepay = signal<IouRecord | null>(null);
  readonly bannerError = signal<string | null>(null);

  readonly currentUserId = computed(() => {
    const token = this.authStore.accessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return (payload.sub as string) ?? null;
    } catch {
      return null;
    }
  });

  readonly primaryCurrency = computed<'KES' | 'USD'>(() => {
    const main = this.accounts().find((a) => a.type === 'MAIN');
    return main?.currency ?? 'KES';
  });

  readonly totalReceivableMinor = computed(() =>
    this.ious()
      .filter(
        (i) =>
          i.direction === 'LENT' &&
          i.currency === this.primaryCurrency() &&
          (i.status === 'OPEN' || i.status === 'PARTIALLY_PAID'),
      )
      .reduce((sum, i) => sum + i.remaining_minor, 0),
  );

  readonly totalPayableMinor = computed(() =>
    this.ious()
      .filter(
        (i) =>
          i.direction === 'BORROWED' &&
          i.currency === this.primaryCurrency() &&
          (i.status === 'OPEN' || i.status === 'PARTIALLY_PAID'),
      )
      .reduce((sum, i) => sum + i.remaining_minor, 0),
  );

  ngOnInit(): void {
    this.loadAccounts();
    this.loadIous();
  }

  loadAccounts(): void {
    this.ledgerApi.getAccounts().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.accounts ?? []);
        this.accounts.set(list);
      },
      error: () => {
        this.bannerError.set('Failed to load wallet accounts.');
      },
    });
  }

  loadIous(): void {
    this.loadingIous.set(true);
    this.lendingApi.listIous(this.filters()).subscribe({
      next: (res) => {
        this.ious.set(res.items ?? []);
        this.loadingIous.set(false);
      },
      error: (err) => {
        this.loadingIous.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Failed to load IOUs.'));
      },
    });
  }

  onFiltersChange(next: IouFilterState): void {
    this.filters.set(next);
    this.loadIous();
  }

  onCreateIou(payload: CreateIouPayload): void {
    this.creatingIou.set(true);
    this.bannerError.set(null);

    this.lendingApi.createIou(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingIou.set(false);
        this.ious.update((list) => [created, ...list]);
      },
      error: (err) => {
        this.creatingIou.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Failed to create IOU.'));
      },
    });
  }

  onCreateSplit(payload: CreateSplitPayload): void {
    this.creatingSplit.set(true);
    this.bannerError.set(null);

    this.lendingApi.createSplit(payload, crypto.randomUUID()).subscribe({
      next: (res) => {
        this.creatingSplit.set(false);
        this.splitModalOpen.set(false);
        this.ious.update((list) => [...(res.generated_ious ?? []), ...list]);
      },
      error: (err) => {
        this.creatingSplit.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Failed to create bill split.'));
      },
    });
  }

  onRepayRequested(iou: IouRecord): void {
    this.iouToRepay.set(iou);
    this.repayModalOpen.set(true);
  }

  onConfirmRepayment(submission: RepayIouSubmission): void {
    this.repayingIou.set(true);
    this.bannerError.set(null);

    this.lendingApi.repayIou(submission).subscribe({
      next: (res) => {
        this.repayingIou.set(false);
        this.repayModalOpen.set(false);
        this.iouToRepay.set(null);
        this.ious.update((list) =>
          list.map((item) =>
            item.id === res.iou_id
              ? {
                  ...item,
                  paid_minor: res.paid_minor,
                  remaining_minor: res.remaining_minor,
                  status: res.status,
                }
              : item,
          ),
        );
        this.loadAccounts();
      },
      error: (err) => {
        this.repayingIou.set(false);
        this.bannerError.set(this.extractErrorMessage(err, 'Repayment failed.'));
      },
    });
  }

  onWriteOffIou(iouId: string): void {
    this.writingOffId.set(iouId);
    this.bannerError.set(null);

    this.lendingApi.writeOffIou(iouId, crypto.randomUUID()).subscribe({
      next: (updated) => {
        this.writingOffId.set(null);
        this.ious.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
      },
      error: (err) => {
        this.writingOffId.set(null);
        this.bannerError.set(this.extractErrorMessage(err, 'Could not write off IOU.'));
      },
    });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    const body = (err as { error?: { error?: string | { message?: string }; message?: string } })
      ?.error;
    if (!body) return fallback;
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (typeof body.message === 'string') return body.message;
    if (typeof body.error === 'string') return body.error;
    return fallback;
  }
}
