import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDownLeft,
  lucideArrowUpRight,
  lucideBan,
  lucideCalendar,
  lucideVault,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import { ProgressBarComponent } from '@shared/components/progress-bar/progress-bar.component';
import { StatusBadgeComponent } from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { GoalStatus, SavingsGoalRecord } from '../../data-access/goals-api.service';

export type GoalFilterStatus = 'ALL' | GoalStatus;

@Component({
  selector: 'app-goals-list',
  standalone: true,
  imports: [
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    LockstepLoaderComponent,
    ProgressBarComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
  ],
  providers: [
    provideIcons({
      lucideVault,
      lucideCalendar,
      lucideArrowUpRight,
      lucideArrowDownLeft,
      lucideBan,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <!-- Header & Status Filter -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-mist-100">Savings Vaults & Progress</h2>
          <p class="text-xs text-mist-400">
            Live balances backed by dedicated ledger vault accounts
          </p>
        </div>

        <select
          aria-label="Filter savings goals by status"
          [value]="selectedStatus()"
          (change)="statusChange.emit($any($event.target).value)"
          class="h-8 rounded-md border border-jungle-700 bg-jungle-850 px-2.5 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      @if (loading()) {
        <div class="flex justify-center py-10">
          <app-lockstep-loader label="Loading savings goals..." />
        </div>
      } @else {
        <div class="space-y-3">
          @for (goal of goals(); track goal.id) {
            <div class="rounded-xl border border-jungle-700 bg-jungle-850/75 p-4 space-y-3">
              <!-- Top Row -->
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="font-semibold text-sm text-mist-100">{{ goal.name }}</p>
                    <span
                      hlmBadge
                      variant="outline"
                      class="border-jungle-700 bg-jungle-900 font-mono text-[10px] text-mint-300 gap-1"
                    >
                      <ng-icon name="lucideVault" />
                      {{ goal.vault_account_id.slice(0, 8) }}...
                    </span>
                    @if (goal.target_date) {
                      <span
                        hlmBadge
                        variant="outline"
                        class="border-jungle-700 bg-jungle-900 font-mono text-[10px] text-mist-300 gap-1"
                      >
                        <ng-icon name="lucideCalendar" />
                        DUE {{ goal.target_date }}
                      </span>
                    }
                  </div>
                </div>

                <div class="flex items-center gap-3">
                  <div class="text-right">
                    <p class="text-[10px] uppercase tracking-wider text-mist-500">Remaining</p>
                    <p data-money class="font-mono text-sm font-bold text-mist-100">
                      {{ goal.remaining_minor | minorCurrency: goal.currency }}
                    </p>
                  </div>
                  <app-status-badge [status]="goal.status" />
                </div>
              </div>

              <!-- Progress Bar -->
              <app-progress-bar
                [currentMinor]="goal.saved_minor"
                [totalMinor]="goal.target_minor"
                [currency]="goal.currency"
                [tone]="goal.status === 'COMPLETED' ? 'emerald' : 'amber'"
              />

              <!-- Action Row -->
              @if (goal.status !== 'CANCELLED') {
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span class="text-[11px] text-mist-500">
                    @if (goal.saved_minor > 0) {
                      Withdraw full balance before cancelling goal.
                    }
                  </span>

                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      hlmBtn
                      type="button"
                      size="sm"
                      (click)="contributeRequested.emit(goal)"
                      class="h-7 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-[11px] font-semibold gap-1"
                    >
                      <ng-icon name="lucideArrowUpRight" class="text-xs" />
                      Contribute
                    </button>

                    @if (goal.saved_minor > 0) {
                      <button
                        hlmBtn
                        type="button"
                        size="sm"
                        variant="outline"
                        (click)="withdrawRequested.emit(goal)"
                        class="h-7 border-jungle-700 bg-jungle-900 hover:bg-jungle-800 text-mist-100 text-[11px] gap-1"
                      >
                        <ng-icon name="lucideArrowDownLeft" class="text-xs" />
                        Withdraw
                      </button>
                    } @else {
                      <button
                        hlmBtn
                        type="button"
                        size="sm"
                        variant="outline"
                        [disabled]="cancelingId() === goal.id"
                        (click)="cancelRequested.emit(goal.id)"
                        class="h-7 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-300 text-[11px] gap-1"
                      >
                        <ng-icon name="lucideBan" class="text-xs" />
                        {{ cancelingId() === goal.id ? 'Cancelling...' : 'Cancel Goal' }}
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          } @empty {
            <div
              class="rounded-xl border border-dashed border-jungle-700 py-10 px-4 text-center space-y-1"
            >
              <p class="text-xs font-medium text-mist-300">No savings goals found</p>
              <p class="text-[11px] text-mist-500">
                Create a savings goal on the left to spin up a dedicated vault account.
              </p>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class GoalsListComponent {
  readonly goals = input.required<SavingsGoalRecord[]>();
  readonly selectedStatus = input<GoalFilterStatus>('ALL');
  readonly loading = input<boolean>(false);
  readonly cancelingId = input<string | null>(null);

  readonly statusChange = output<GoalFilterStatus>();
  readonly contributeRequested = output<SavingsGoalRecord>();
  readonly withdrawRequested = output<SavingsGoalRecord>();
  readonly cancelRequested = output<string>();
}
