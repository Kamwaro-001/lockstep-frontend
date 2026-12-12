import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownLeft, lucideArrowUpRight, lucideLock, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { SavingsGoalRecord } from '../../data-access/goals-api.service';

export type GoalTransferDirection = 'contribute' | 'withdraw';

export interface GoalTransferSubmission {
  goalId: string;
  direction: GoalTransferDirection;
  amountMinor: number;
  accountId?: string;
  pin: string;
  idempotencyKey: string;
}

@Component({
  selector: 'app-goal-transfer-modal',
  standalone: true,
  imports: [
    FormsModule,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmFieldImports,
    MoneyInputComponent,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideArrowUpRight, lucideArrowDownLeft, lucideLock, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open() && goal(); as targetGoal) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-jungle-950/80 backdrop-blur-xs p-4"
      >
        <section hlmCard class="w-full max-w-md bg-jungle-900 border-jungle-700 p-6 space-y-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <ng-icon
                  [name]="
                    direction() === 'contribute' ? 'lucideArrowUpRight' : 'lucideArrowDownLeft'
                  "
                  class="text-canopy-400 text-lg"
                />
                <h2 class="text-base font-bold text-mist-100">
                  {{ direction() === 'contribute' ? 'Contribute to Goal' : 'Withdraw from Goal' }}
                </h2>
              </div>
              <p class="text-xs text-mist-400 mt-0.5">
                {{ targetGoal.name }} · Saved:
                <span class="font-mono text-mint-300">
                  {{ targetGoal.saved_minor | minorCurrency: targetGoal.currency }}
                </span>
              </p>
            </div>

            <button
              type="button"
              (click)="open.set(false)"
              class="text-mist-400 hover:text-mist-100 p-1 rounded"
              aria-label="Close goal transfer modal"
            >
              <ng-icon name="lucideX" />
            </button>
          </div>

          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <!-- Account Selector -->
            <div hlmField>
              <label hlmLabel for="goal-account" class="text-xs text-mist-100">
                {{ direction() === 'contribute' ? 'Source Account' : 'Destination Account' }}
              </label>
              <select
                id="goal-account"
                name="goalAccount"
                [ngModel]="selectedAccountId()"
                (ngModelChange)="selectedAccountId.set($event)"
                class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
              >
                <option value="">Default Active MAIN ({{ targetGoal.currency }})</option>
                @for (acc of matchingAccounts(); track acc.id) {
                  <option [value]="acc.id">
                    {{ acc.name }} — {{ acc.balance_minor | minorCurrency: acc.currency }}
                  </option>
                }
              </select>
            </div>

            <!-- Amount -->
            <div hlmField>
              <div class="flex items-center justify-between">
                <label hlmLabel for="goal-transfer-amount" class="text-xs text-mist-100"
                  >Amount</label
                >
                @if (direction() === 'withdraw') {
                  <button
                    type="button"
                    (click)="amountMinor.set(targetGoal.saved_minor)"
                    class="text-[11px] font-mono text-canopy-400 hover:underline"
                  >
                    Withdraw All ({{ targetGoal.saved_minor | minorCurrency: targetGoal.currency }})
                  </button>
                } @else if (targetGoal.remaining_minor > 0) {
                  <button
                    type="button"
                    (click)="amountMinor.set(targetGoal.remaining_minor)"
                    class="text-[11px] font-mono text-canopy-400 hover:underline"
                  >
                    Fill Target ({{
                      targetGoal.remaining_minor | minorCurrency: targetGoal.currency
                    }})
                  </button>
                }
              </div>

              <app-money-input
                inputId="goal-transfer-amount"
                [currency]="targetGoal.currency"
                [(minorUnits)]="amountMinor"
              />
            </div>

            <!-- Transaction PIN -->
            <div hlmField>
              <label
                hlmLabel
                for="goal-pin"
                class="text-xs text-mist-100 flex items-center gap-1.5"
              >
                <ng-icon name="lucideLock" class="text-canopy-400 text-xs" />
                Transaction PIN
              </label>
              <input
                hlmInput
                id="goal-pin"
                name="goalPin"
                type="password"
                inputmode="numeric"
                maxlength="6"
                required
                placeholder="••••"
                [ngModel]="pin()"
                (ngModelChange)="pin.set($event)"
                class="bg-jungle-850 border-jungle-700 font-mono text-center tracking-[0.4em] text-mist-100"
              />
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                hlmBtn
                type="button"
                variant="outline"
                (click)="open.set(false)"
                class="border-jungle-700 bg-jungle-850 text-mist-100 text-xs"
              >
                Cancel
              </button>

              <button
                hlmBtn
                type="submit"
                [disabled]="!canSubmit()"
                class="bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-xs font-semibold"
              >
                {{
                  submitting()
                    ? 'Processing...'
                    : direction() === 'contribute'
                      ? 'Confirm Contribution'
                      : 'Confirm Withdrawal'
                }}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
})
export class GoalTransferModalComponent {
  readonly open = model<boolean>(false);
  readonly goal = input<SavingsGoalRecord | null>(null);
  readonly direction = input<GoalTransferDirection>('contribute');
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly confirmed = output<GoalTransferSubmission>();

  protected readonly selectedAccountId = signal('');
  protected readonly amountMinor = signal(0);
  protected readonly pin = signal('');

  constructor() {
    effect(() => {
      if (this.open()) {
        this.selectedAccountId.set('');
        this.amountMinor.set(0);
        this.pin.set('');
      }
    });
  }

  protected readonly matchingAccounts = computed(() => {
    const g = this.goal();
    if (!g) return [];
    return this.accounts().filter(
      (a) => a.currency === g.currency && a.type !== 'EXTERNAL' && a.id !== g.vault_account_id,
    );
  });

  protected readonly canSubmit = computed(() => {
    const g = this.goal();
    if (!g || this.submitting() || this.amountMinor() <= 0 || !/^\d{4,6}$/.test(this.pin())) {
      return false;
    }
    if (this.direction() === 'withdraw') {
      return this.amountMinor() <= g.saved_minor;
    }
    return true;
  });

  protected onSubmit(): void {
    const g = this.goal();
    if (!g || !this.canSubmit()) return;

    this.confirmed.emit({
      goalId: g.id,
      direction: this.direction(),
      amountMinor: this.amountMinor(),
      accountId: this.selectedAccountId() || undefined,
      pin: this.pin(),
      idempotencyKey: crypto.randomUUID(),
    });
  }
}
