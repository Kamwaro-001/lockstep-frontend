import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAlertTriangle,
  lucideCalendar,
  lucideFolder,
  lucideTag,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import { ProgressBarComponent } from '@shared/components/progress-bar/progress-bar.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { BudgetRecord } from '../../data-access/budgeting-api.service';

@Component({
  selector: 'app-budget-list',
  standalone: true,
  imports: [
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    LockstepLoaderComponent,
    ProgressBarComponent,
    MinorCurrencyPipe,
  ],
  providers: [
    provideIcons({ lucideCalendar, lucideFolder, lucideTag, lucideAlertTriangle, lucideTrash2 }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <!-- Header & Period Filter -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-mist-100">Monthly Budgets & Burn Progress</h2>
          <p class="text-xs text-mist-400">
            Real-time spending caps and triggered threshold alerts
          </p>
        </div>

        <div class="flex items-center gap-2">
          <label for="budget-filter-period" class="text-[11px] font-mono text-mist-400"
            >PERIOD:</label
          >
          <input
            id="budget-filter-period"
            type="month"
            [value]="selectedPeriod()"
            (change)="periodChange.emit($any($event.target).value)"
            class="h-8 rounded-md border border-jungle-700 bg-jungle-850 px-2.5 font-mono text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
          />
          @if (selectedPeriod()) {
            <button
              hlmBtn
              type="button"
              size="sm"
              variant="outline"
              (click)="periodChange.emit('')"
              class="h-8 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-300 text-[11px]"
            >
              All Months
            </button>
          }
        </div>
      </div>

      <!-- Budget Cards -->
      @if (loading()) {
        <div class="flex justify-center py-10">
          <app-lockstep-loader label="Loading budgets..." />
        </div>
      } @else {
        <div class="space-y-3">
          @for (budget of budgets(); track budget.id) {
            <div class="rounded-xl border border-jungle-700 bg-jungle-850/75 p-4 space-y-3">
              <!-- Top Row: Scope Badge, Name, Remaining, Delete -->
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    @if (budget.category_code) {
                      <span
                        hlmBadge
                        variant="outline"
                        class="border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[10px] gap-1"
                      >
                        <ng-icon name="lucideFolder" />
                        CATEGORY
                      </span>
                      <p class="font-mono font-bold text-sm text-mist-100">
                        {{ budget.category_code }}
                      </p>
                    } @else {
                      <span
                        hlmBadge
                        variant="outline"
                        class="border-jungle-600 bg-jungle-900 text-mint-300 font-mono text-[10px] gap-1"
                      >
                        <ng-icon name="lucideTag" />
                        TAG
                      </span>
                      <p class="font-semibold text-sm text-mist-100">
                        {{ budget.tag_name || 'Tagged Spend' }}
                      </p>
                    }

                    <span
                      hlmBadge
                      variant="outline"
                      class="border-jungle-700 bg-jungle-900 font-mono text-[10px] text-mist-300 gap-1"
                    >
                      <ng-icon name="lucideCalendar" />
                      {{ budget.period_month }}
                    </span>
                  </div>

                  <p class="font-mono text-[11px] text-mist-400">
                    Thresholds: {{ budget.alert_thresholds.join('%, ') }}%
                  </p>
                </div>

                <div class="flex items-center gap-3">
                  <div class="text-right">
                    <p class="text-[10px] uppercase tracking-wider text-mist-500">
                      {{ budget.remaining_minor < 0 ? 'Over Limit' : 'Remaining' }}
                    </p>
                    <p
                      data-money
                      class="font-mono text-sm font-bold"
                      [class]="budget.remaining_minor < 0 ? 'text-red-400' : 'text-canopy-400'"
                    >
                      {{ budget.remaining_minor | minorCurrency: budget.currency }}
                    </p>
                  </div>

                  <button
                    hlmBtn
                    type="button"
                    size="sm"
                    variant="outline"
                    [disabled]="deletingId() === budget.id"
                    (click)="deleteRequested.emit(budget.id)"
                    class="h-8 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-300 px-2"
                    aria-label="Delete budget"
                  >
                    <ng-icon name="lucideTrash2" class="text-xs" />
                  </button>
                </div>
              </div>

              <!-- Spending Progress -->
              <app-progress-bar
                [currentMinor]="budget.spent_minor"
                [totalMinor]="budget.limit_minor"
                [currency]="budget.currency"
                [tone]="budget.percent_used >= 80 ? 'amber' : 'emerald'"
              />

              <!-- Triggered Alerts Strip -->
              @if (budget.triggered_alerts.length > 0) {
                <div class="flex flex-wrap items-center gap-2 pt-1">
                  @for (alert of budget.triggered_alerts; track alert.id) {
                    <span
                      hlmBadge
                      variant="outline"
                      [class]="
                        alert.threshold_percent >= 100
                          ? 'border-[#6E332F] bg-[#3D1F1D] text-[#F87171] font-mono text-[10px] gap-1'
                          : 'border-[#664D22] bg-[#3D2E14] text-[#FBBF24] font-mono text-[10px] gap-1'
                      "
                    >
                      <ng-icon name="lucideAlertTriangle" />
                      {{ alert.threshold_percent }}% REACHED ({{
                        alert.spent_minor_at_trigger | minorCurrency: budget.currency
                      }})
                    </span>
                  }
                </div>
              }
            </div>
          } @empty {
            <div
              class="rounded-xl border border-dashed border-jungle-700 py-10 px-4 text-center space-y-1"
            >
              <p class="text-xs font-medium text-mist-300">No budgets configured for this view</p>
              <p class="text-[11px] text-mist-500">
                Set a monthly category or tag cap on the left to track spending burn.
              </p>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class BudgetListComponent {
  readonly budgets = input.required<BudgetRecord[]>();
  readonly selectedPeriod = input<string>('');
  readonly loading = input<boolean>(false);
  readonly deletingId = input<string | null>(null);

  readonly periodChange = output<string>();
  readonly deleteRequested = output<string>();
}
