import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDownLeft,
  lucideArrowUpRight,
  lucideBan,
  lucideCheckCircle,
  lucideSplit,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { CopyUrlBoxComponent } from '@shared/components/copy-url-box/copy-url-box.component';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import { ProgressBarComponent } from '@shared/components/progress-bar/progress-bar.component';
import { StatusBadgeComponent } from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { IouDirection } from '../create-iou-card/create-iou-card.component';

export type IouStatus = 'OPEN' | 'PARTIALLY_PAID' | 'SETTLED' | 'WRITTEN_OFF';

export interface IouPaymentLink {
  link_id: string;
  code: string;
  short_url: string;
  status: 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'REVOKED';
  expires_at: string;
  amount_minor: number | null;
  currency: 'KES' | 'USD';
}

export interface IouRecord {
  id: string;
  owner_user_id: string;
  split_id: string | null;
  counterparty_user_id: string | null;
  external_name: string | null;
  direction: IouDirection;
  status: IouStatus;
  title: string | null;
  notes: string | null;
  total_minor: number;
  paid_minor: number;
  remaining_minor: number;
  currency: 'KES' | 'USD';
  payment_link_id: string | null;
  payment_link: IouPaymentLink | null;
  due_at: string | null;
  settled_at: string | null;
  written_off_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IouFilterState {
  status: IouStatus | 'ALL';
  direction: IouDirection | 'ALL';
}

@Component({
  selector: 'app-iou-list',
  standalone: true,
  imports: [
    DatePipe,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    CopyUrlBoxComponent,
    LockstepLoaderComponent,
    ProgressBarComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
  ],
  providers: [
    provideIcons({
      lucideArrowUpRight,
      lucideArrowDownLeft,
      lucideCheckCircle,
      lucideBan,
      lucideSplit,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <!-- Header & Filters -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-mist-100">Active & Historical IOUs</h2>
          <p class="text-xs text-mist-400">Track receivables, payables, and bill-split shares</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Direction Filter -->
          <select
            aria-label="Filter by direction"
            [value]="filters().direction"
            (change)="onDirectionChange($any($event.target).value)"
            class="h-8 rounded-md border border-jungle-700 bg-jungle-850 px-2.5 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
          >
            <option value="ALL">All Directions</option>
            <option value="LENT">Lent (Receivable)</option>
            <option value="BORROWED">Borrowed (Payable)</option>
          </select>

          <!-- Status Filter -->
          <select
            aria-label="Filter by status"
            [value]="filters().status"
            (change)="onStatusChange($any($event.target).value)"
            class="h-8 rounded-md border border-jungle-700 bg-jungle-850 px-2.5 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="SETTLED">Settled</option>
            <option value="WRITTEN_OFF">Written Off</option>
          </select>
        </div>
      </div>

      <!-- IOU Items -->
      @if (loading()) {
        <div class="flex justify-center py-10">
          <app-lockstep-loader label="Loading IOUs..." />
        </div>
      } @else {
        <div class="space-y-3">
          @for (iou of ious(); track iou.id) {
            <div class="rounded-xl border border-jungle-700 bg-jungle-850/75 p-4 space-y-3">
              <!-- Top Row: Title, Badges, Remaining Balance -->
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      hlmBadge
                      variant="outline"
                      [class]="
                        iou.direction === 'LENT'
                          ? 'border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[10px] gap-1'
                          : 'border-[#664D22] bg-[#3D2E14] text-[#FBBF24] font-mono text-[10px] gap-1'
                      "
                    >
                      <ng-icon
                        [name]="
                          iou.direction === 'LENT' ? 'lucideArrowUpRight' : 'lucideArrowDownLeft'
                        "
                      />
                      {{ iou.direction }}
                    </span>

                    <p class="font-semibold text-sm text-mist-100 truncate">
                      {{ iou.title || 'Direct IOU' }}
                    </p>

                    @if (iou.split_id) {
                      <span
                        hlmBadge
                        variant="outline"
                        class="border-jungle-600 bg-jungle-900 font-mono text-[10px] text-mint-300 gap-1"
                      >
                        <ng-icon name="lucideSplit" />
                        SPLIT
                      </span>
                    }
                  </div>

                  <p class="text-xs text-mist-400">
                    Counterparty:
                    <span class="font-mono text-mint-300">
                      {{
                        iou.external_name
                          ? iou.external_name + ' (Off-app)'
                          : 'User ' + (iou.counterparty_user_id?.slice(0, 8) || 'Registered')
                      }}
                    </span>
                    @if (iou.notes) {
                      <span class="text-mist-500"> · {{ iou.notes }}</span>
                    }
                  </p>
                </div>

                <div class="flex items-center gap-2.5">
                  <div class="text-right">
                    <p class="text-[10px] uppercase tracking-wider text-mist-500">Remaining</p>
                    <p data-money class="font-mono text-sm font-bold text-mist-100">
                      {{ iou.remaining_minor | minorCurrency: iou.currency }}
                    </p>
                  </div>
                  <app-status-badge [status]="iou.status" />
                </div>
              </div>

              <!-- Settlement Progress -->
              <app-progress-bar
                [currentMinor]="iou.paid_minor"
                [totalMinor]="iou.total_minor"
                [currency]="iou.currency"
                [tone]="iou.direction === 'LENT' ? 'emerald' : 'amber'"
              />

              <!-- Optional Embedded Payment Link -->
              @if (iou.payment_link && iou.payment_link.status === 'ACTIVE') {
                <app-copy-url-box [url]="iou.payment_link.short_url" />
              }

              <!-- Footer Metadata & Actions -->
              <div
                class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-mist-400"
              >
                <div class="font-mono space-x-3">
                  <span>CREATED: {{ iou.created_at | date: 'yyyy-MM-dd' : 'UTC' }}</span>
                  @if (iou.due_at) {
                    <span class="text-amber-300"
                      >DUE: {{ iou.due_at | date: 'yyyy-MM-dd' : 'UTC' }}</span
                    >
                  }
                </div>

                @if (iou.status === 'OPEN' || iou.status === 'PARTIALLY_PAID') {
                  <div class="flex items-center gap-2">
                    <button
                      hlmBtn
                      type="button"
                      size="sm"
                      (click)="repayRequested.emit(iou)"
                      class="h-7 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-[11px] font-semibold gap-1"
                    >
                      <ng-icon name="lucideCheckCircle" class="text-xs" />
                      Record Repayment
                    </button>

                    @if (iou.owner_user_id === currentUserId()) {
                      <button
                        hlmBtn
                        type="button"
                        size="sm"
                        variant="outline"
                        [disabled]="writingOffId() === iou.id"
                        (click)="writeOffRequested.emit(iou.id)"
                        class="h-7 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-100 text-[11px] gap-1"
                      >
                        <ng-icon name="lucideBan" class="text-xs" />
                        {{ writingOffId() === iou.id ? 'Writing Off...' : 'Write Off' }}
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          } @empty {
            <div
              class="rounded-xl border border-dashed border-jungle-700 py-10 px-4 text-center space-y-1"
            >
              <p class="text-xs font-medium text-mist-300">No IOUs match the current filters</p>
              <p class="text-[11px] text-mist-500">
                Record a direct loan on the left or split a bill to generate participant IOUs.
              </p>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class IouListComponent {
  readonly ious = input.required<IouRecord[]>();
  readonly currentUserId = input<string | null>(null);
  readonly loading = input<boolean>(false);
  readonly writingOffId = input<string | null>(null);
  readonly filters = input<IouFilterState>({ status: 'ALL', direction: 'ALL' });

  readonly filtersChange = output<IouFilterState>();
  readonly repayRequested = output<IouRecord>();
  readonly writeOffRequested = output<string>();

  protected onDirectionChange(direction: IouDirection | 'ALL'): void {
    this.filtersChange.emit({ ...this.filters(), direction });
  }

  protected onStatusChange(status: IouStatus | 'ALL'): void {
    this.filtersChange.emit({ ...this.filters(), status });
  }
}
