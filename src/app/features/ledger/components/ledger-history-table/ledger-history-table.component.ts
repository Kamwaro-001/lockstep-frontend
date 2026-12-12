import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronDown,
  lucideChevronLeft,
  lucideChevronRight,
  lucideChevronUp,
  lucideRotateCcw,
  lucideSearch,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import {
  StatusBadgeComponent,
  WalletStatus,
} from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { TransactionTagsPopoverComponent } from '@app/features/budgeting/components/transaction-tags-popover/transaction-tags-popover.component';
import { TagRecord } from '@app/features/budgeting/data-access/budgeting-api.service';

export interface LedgerPostingLeg {
  direction: 'DEBIT' | 'CREDIT';
  account_label: string;
  amount_minor: number;
}

export interface LedgerHistoryItem {
  tx_id: string;
  created_at: string;
  direction: 'DEBIT' | 'CREDIT';
  type_label: string;
  note: string;
  status: WalletStatus;
  amount_minor: number;
  running_balance_minor: number;
  currency: 'KES' | 'USD';
  postings?: LedgerPostingLeg[];
}

@Component({
  selector: 'app-ledger-history-table',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmBadgeImports,
    LockstepLoaderComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
    TransactionTagsPopoverComponent,
  ],
  providers: [
    provideIcons({
      lucideSearch,
      lucideChevronLeft,
      lucideChevronRight,
      lucideChevronDown,
      lucideChevronUp,
      lucideRotateCcw,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <!-- Header & Filters -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-mist-100">
            Ledger Activity & Double-Entry History
          </h2>
          <p class="text-xs text-mist-400">
            Immutable postings for
            <span class="font-mono text-mint-300">{{ activeAccountName() }}</span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Search -->
          <div class="relative">
            <ng-icon
              name="lucideSearch"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mist-400 text-xs"
            />
            <input
              hlmInput
              type="text"
              placeholder="Search note or tx_id..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              class="h-8 w-48 bg-jungle-850 border-jungle-700 pl-8 text-xs text-mist-100 placeholder:text-mist-600"
            />
          </div>

          <!-- Status Filter -->
          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            class="h-8 rounded-md border border-jungle-700 bg-jungle-850 px-2.5 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
          >
            <option value="ALL">Status: All</option>
            <option value="SETTLED">Settled</option>
            <option value="REVERSED">Reversed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>

          <!-- Cursor Pagination Controls -->
          <div
            class="flex items-center gap-1 rounded-md border border-jungle-700 bg-jungle-850 p-0.5"
          >
            <button
              type="button"
              [disabled]="!hasPrevCursor() || loading()"
              (click)="prevPage.emit()"
              class="p-1 text-mist-400 hover:text-mist-100 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ng-icon name="lucideChevronLeft" />
            </button>
            <span class="px-2 font-mono text-xs text-mist-100">{{ pageNumber() }}</span>
            <button
              type="button"
              [disabled]="!hasNextCursor() || loading()"
              (click)="nextPage.emit()"
              class="p-1 text-mist-400 hover:text-mist-100 disabled:opacity-40"
              aria-label="Next page"
            >
              <ng-icon name="lucideChevronRight" />
            </button>
          </div>
        </div>
      </div>

      <!-- Ledger Statement Table -->
      <div class="overflow-x-auto rounded-lg border border-jungle-700">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-jungle-850 border-b border-jungle-700 text-[11px] font-semibold uppercase tracking-wider text-mist-400"
            >
              <th class="py-2.5 px-3.5">Date / Time (UTC)</th>
              <th class="py-2.5 px-3.5">Tx ID & Note</th>
              <th class="py-2.5 px-3.5">Type</th>
              <th class="py-2.5 px-3.5">Postings</th>
              <th class="py-2.5 px-3.5">Status</th>
              <th class="py-2.5 px-3.5 text-right">Amount</th>
              <th class="py-2.5 px-3.5 text-right">Running Balance</th>
              <th class="py-2.5 px-3.5 text-right">Actions</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-jungle-700/70 text-xs">
            @for (item of filteredItems(); track item.tx_id) {
              <tr class="hover:bg-jungle-850/50 transition-colors">
                <td class="py-3 px-3.5 font-mono text-[11px] text-mist-400 whitespace-nowrap">
                  {{ item.created_at | date: 'yyyy-MM-dd HH:mm:ss' : 'UTC' }}
                </td>

                <td class="py-3 px-3.5">
                  <p class="font-mono text-[11px] text-mint-300">{{ item.tx_id }}</p>
                  <p class="text-mist-100 mt-0.5">{{ item.note || '—' }}</p>
                </td>

                <td class="py-3 px-3.5">
                  <span
                    hlmBadge
                    variant="outline"
                    class="border-jungle-700 bg-jungle-850 text-mist-400 text-[11px]"
                  >
                    {{ item.type_label }}
                  </span>
                </td>

                <td class="py-3 px-3.5 font-mono text-[11px] text-mist-400">
                  @if (item.postings?.length) {
                    @for (leg of item.postings; track $index) {
                      <div>{{ leg.direction }}: {{ leg.account_label }}</div>
                    }
                  } @else {
                    <span>{{ item.direction }} entry</span>
                  }
                </td>

                <td class="py-3 px-3.5">
                  <app-status-badge [status]="item.status" />
                </td>

                <td
                  data-money
                  class="py-3 px-3.5 text-right font-mono font-semibold whitespace-nowrap"
                  [class.text-canopy-400]="item.direction === 'CREDIT'"
                  [class.text-mist-100]="item.direction === 'DEBIT'"
                >
                  {{ item.direction === 'CREDIT' ? '+' : '-'
                  }}{{ item.amount_minor | minorCurrency: item.currency }}
                </td>

                <td
                  data-money
                  class="py-3 px-3.5 text-right font-mono text-mist-100 whitespace-nowrap"
                >
                  {{ item.running_balance_minor | minorCurrency: item.currency }}
                </td>

                <td class="py-3 px-3.5 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1.5">
                    <app-transaction-tags-popover
                      [transactionId]="item.tx_id"
                      [availableTags]="availableTags()"
                    />

                    @if (item.status === 'SETTLED') {
                      <button
                        hlmBtn
                        type="button"
                        size="sm"
                        variant="outline"
                        (click)="reverseRequested.emit(item)"
                        class="h-7 border-jungle-700 bg-jungle-850 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-100 text-[11px] gap-1"
                      >
                        <ng-icon name="lucideRotateCcw" class="text-xs" />
                        Reverse [Void]
                      </button>
                    }

                    @if (item.postings?.length) {
                      <button
                        hlmBtn
                        type="button"
                        size="sm"
                        variant="ghost"
                        (click)="toggleExpand(item.tx_id)"
                        class="h-7 px-2 text-mist-400 hover:text-mist-100 text-[11px] gap-1"
                      >
                        Postings
                        <ng-icon
                          [name]="
                            expandedTxId() === item.tx_id ? 'lucideChevronUp' : 'lucideChevronDown'
                          "
                        />
                      </button>
                    }
                  </div>
                </td>
              </tr>

              <!-- Expandable Double-Entry Breakdown Sub-Row -->
              @if (expandedTxId() === item.tx_id && item.postings?.length) {
                <tr class="bg-jungle-950/80">
                  <td colspan="8" class="px-6 py-3">
                    <div
                      class="rounded-md border border-jungle-700 bg-jungle-900/90 p-3 font-mono text-[11px] space-y-1"
                    >
                      <p class="font-sans font-semibold text-mist-100 mb-1.5">
                        Postings Breakdown ({{ item.tx_id }})
                      </p>
                      @for (leg of item.postings; track $index) {
                        <div class="flex items-center justify-between">
                          <span class="text-mist-400"
                            >{{ leg.direction }}: {{ leg.account_label }}</span
                          >
                          <span
                            [class]="
                              leg.direction === 'DEBIT' ? 'text-canopy-400' : 'text-mist-100'
                            "
                          >
                            {{ leg.direction === 'DEBIT' ? '+' : '-'
                            }}{{ leg.amount_minor | minorCurrency: item.currency }}
                          </span>
                        </div>
                      }
                    </div>
                  </td>
                </tr>
              }
            } @empty {
              <tr>
                <td colspan="8" class="py-10 text-center text-xs text-mist-400">
                  @if (loading()) {
                    <div class="flex justify-center">
                      <app-lockstep-loader label="Loading double-entry postings..." />
                    </div>
                  } @else {
                    No ledger transactions found for this filter.
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class LedgerHistoryTableComponent {
  readonly items = input.required<LedgerHistoryItem[]>();
  readonly activeAccountName = input<string>('MAIN WALLET');
  readonly loading = input<boolean>(false);
  readonly pageNumber = input<number>(1);
  readonly hasNextCursor = input<boolean>(false);
  readonly hasPrevCursor = input<boolean>(false);

  readonly nextPage = output<void>();
  readonly prevPage = output<void>();
  readonly reverseRequested = output<LedgerHistoryItem>();

  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<'ALL' | WalletStatus>('ALL');
  protected readonly expandedTxId = signal<string | null>(null);

  readonly availableTags = input<TagRecord[]>([]);

  protected readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();

    return this.items().filter((item) => {
      const matchesStatus = status === 'ALL' || item.status === status;
      const matchesQuery =
        !query ||
        item.tx_id.toLowerCase().includes(query) ||
        item.note.toLowerCase().includes(query) ||
        item.type_label.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  });

  protected toggleExpand(txId: string): void {
    this.expandedTxId.update((current) => (current === txId ? null : txId));
  }
}
