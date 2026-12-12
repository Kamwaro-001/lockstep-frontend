import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlertTriangle, lucideBan, lucideClock, lucideRepeat } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import { StatusBadgeComponent } from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { ScheduledTransferRecord } from '../../data-access/automation-api.service';

@Component({
  selector: 'app-schedules-list',
  standalone: true,
  imports: [
    DatePipe,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    LockstepLoaderComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideRepeat, lucideClock, lucideAlertTriangle, lucideBan })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold text-mist-100">Recurring Scheduled Transfers</h2>
          <p class="text-xs text-mist-400">
            Standing orders executed automatically by background workers
          </p>
        </div>

        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
        >
          {{ schedules().length }} {{ schedules().length === 1 ? 'rule' : 'rules' }}
        </span>
      </div>

      @if (loading()) {
        <div class="flex justify-center py-10">
          <app-lockstep-loader label="Loading schedules..." />
        </div>
      } @else {
        <div class="space-y-3">
          @for (item of schedules(); track item.id) {
            <div class="rounded-xl border border-jungle-700 bg-jungle-850/75 p-4 space-y-3">
              <!-- Top Row -->
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      hlmBadge
                      variant="outline"
                      class="border-jungle-600 bg-jungle-900 font-mono text-[10px] text-mint-300 gap-1"
                    >
                      <ng-icon name="lucideRepeat" />
                      {{ formatInterval(item.interval_seconds) }}
                    </span>

                    <p class="font-semibold text-sm text-mist-100">
                      {{ destinationLabel(item) }}
                    </p>
                  </div>

                  @if (item.reference) {
                    <p class="text-xs text-mist-400">{{ item.reference }}</p>
                  }
                </div>

                <div class="flex items-center gap-3">
                  <span data-money class="font-mono text-sm font-bold text-mist-100">
                    {{ item.amount_minor | minorCurrency: item.currency }}
                  </span>
                  <app-status-badge [status]="item.status" />
                </div>
              </div>

              <!-- Error / Pause Warning Banner -->
              @if (item.last_error) {
                <div
                  class="rounded-lg border border-[#6E332F] bg-[#3D1F1D]/70 px-3 py-2 text-[11px] text-[#F87171] flex items-start gap-2"
                >
                  <ng-icon name="lucideAlertTriangle" class="shrink-0 mt-0.5" />
                  <span> Failures: {{ item.failure_count }}/3 — {{ item.last_error }} </span>
                </div>
              }

              <!-- Timestamps & Cancel Action -->
              <div
                class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-mist-400"
              >
                <div class="font-mono flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span class="inline-flex items-center gap-1 text-mint-300">
                    <ng-icon name="lucideClock" />
                    NEXT: {{ item.next_run_at | date: 'yyyy-MM-dd HH:mm' : 'UTC' }} UTC
                  </span>
                  @if (item.last_run_at) {
                    <span>LAST: {{ item.last_run_at | date: 'yyyy-MM-dd HH:mm' : 'UTC' }} UTC</span>
                  }
                </div>

                @if (item.status === 'ACTIVE' || item.status === 'PAUSED') {
                  <button
                    hlmBtn
                    type="button"
                    size="sm"
                    variant="outline"
                    [disabled]="cancelingId() === item.id"
                    (click)="cancelRequested.emit(item.id)"
                    class="h-7 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-100 text-[11px] gap-1"
                  >
                    <ng-icon name="lucideBan" class="text-xs" />
                    {{ cancelingId() === item.id ? 'Canceling...' : 'Cancel Rule' }}
                  </button>
                }
              </div>
            </div>
          } @empty {
            <div
              class="rounded-xl border border-dashed border-jungle-700 py-10 px-4 text-center space-y-1"
            >
              <p class="text-xs font-medium text-mist-300">No scheduled transfers configured</p>
              <p class="text-[11px] text-mist-500">
                Create a recurring rule on the left to automate P2P payouts, vault sweeps, or
                expenses.
              </p>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class SchedulesListComponent {
  readonly schedules = input.required<ScheduledTransferRecord[]>();
  readonly loading = input<boolean>(false);
  readonly cancelingId = input<string | null>(null);

  readonly cancelRequested = output<string>();

  protected destinationLabel(item: ScheduledTransferRecord): string {
    if (item.destination_handle) {
      return `P2P → ${item.destination_handle.startsWith('@') ? item.destination_handle : '@' + item.destination_handle}`;
    }
    if (item.destination_category_code) {
      return `Expense → ${item.destination_category_code}`;
    }
    if (item.destination_account_id) {
      return `Internal Account → ${item.destination_account_id.slice(0, 8)}...`;
    }
    return 'Scheduled Transfer';
  }

  protected formatInterval(seconds: number): string {
    if (seconds % 86400 === 0) {
      const days = seconds / 86400;
      return days === 1 ? 'DAILY' : `EVERY ${days}D`;
    }
    if (seconds % 3600 === 0) {
      const hours = seconds / 3600;
      return hours === 1 ? 'HOURLY' : `EVERY ${hours}H`;
    }
    return `EVERY ${seconds}S`;
  }
}
