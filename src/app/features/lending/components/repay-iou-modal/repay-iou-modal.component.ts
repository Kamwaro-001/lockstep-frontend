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
import { lucideBanknote, lucideWallet, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { IouRecord } from '../iou-list/iou-list.component';

export type RepaymentSettlementMode = 'WALLET_TRANSFER' | 'EXTERNAL_CASH';

export interface RepayIouSubmission {
  iouId: string;
  payload: {
    amount_minor: number;
    settlement_mode: RepaymentSettlementMode;
    source_account_id?: string;
    external_reference?: string;
  };
  pin?: string;
  idempotencyKey: string;
}

@Component({
  selector: 'app-repay-iou-modal',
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
  providers: [provideIcons({ lucideWallet, lucideBanknote, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open() && iou(); as activeIou) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-jungle-950/80 backdrop-blur-xs p-4"
      >
        <section hlmCard class="w-full max-w-md bg-jungle-900 border-jungle-700 p-6 space-y-5">
          <!-- Header -->
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-mist-100">Record IOU Repayment</h2>
              <p class="text-xs text-mist-400 mt-0.5">
                {{ activeIou.title || 'Direct IOU' }} · Remaining:
                <span class="font-mono text-mint-300">
                  {{ activeIou.remaining_minor | minorCurrency: activeIou.currency }}
                </span>
              </p>
            </div>

            <button
              type="button"
              (click)="close()"
              class="text-mist-400 hover:text-mist-100 p-1 rounded"
              aria-label="Close modal"
            >
              <ng-icon name="lucideX" />
            </button>
          </div>

          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <!-- Settlement Mode Switcher -->
            <div hlmField>
              <label hlmLabel class="text-xs text-mist-100">Settlement Mode</label>
              <div
                class="grid grid-cols-2 rounded-md border border-jungle-700 bg-jungle-850 p-1 text-xs"
              >
                <button
                  type="button"
                  (click)="settlementMode.set('WALLET_TRANSFER')"
                  [class]="
                    settlementMode() === 'WALLET_TRANSFER'
                      ? 'rounded bg-canopy-500 py-1.5 font-semibold text-mist-100 flex items-center justify-center gap-1.5'
                      : 'py-1.5 text-mist-400 hover:text-mist-100 flex items-center justify-center gap-1.5'
                  "
                >
                  <ng-icon name="lucideWallet" />
                  Wallet Transfer
                </button>
                <button
                  type="button"
                  (click)="settlementMode.set('EXTERNAL_CASH')"
                  [class]="
                    settlementMode() === 'EXTERNAL_CASH'
                      ? 'rounded bg-canopy-500 py-1.5 font-semibold text-mist-100 flex items-center justify-center gap-1.5'
                      : 'py-1.5 text-mist-400 hover:text-mist-100 flex items-center justify-center gap-1.5'
                  "
                >
                  <ng-icon name="lucideBanknote" />
                  External Cash
                </button>
              </div>
            </div>

            <!-- Amount Input + Full Settlement Shortcut -->
            <div hlmField>
              <div class="flex items-center justify-between">
                <label hlmLabel for="repay-amount" class="text-xs text-mist-100"
                  >Repayment Amount</label
                >
                <button
                  type="button"
                  (click)="amountMinor.set(activeIou.remaining_minor)"
                  class="font-mono text-[11px] text-mint-300 hover:underline"
                >
                  Settle Full ({{ activeIou.remaining_minor | minorCurrency: activeIou.currency }})
                </button>
              </div>

              <app-money-input
                inputId="repay-amount"
                [currency]="activeIou.currency"
                [(minorUnits)]="amountMinor"
              />

              @if (amountMinor() > activeIou.remaining_minor) {
                <p class="text-[11px] text-red-400">
                  Amount cannot exceed remaining balance ({{
                    activeIou.remaining_minor | minorCurrency: activeIou.currency
                  }}).
                </p>
              }
            </div>

            @if (settlementMode() === 'WALLET_TRANSFER') {
              <!-- Source Account -->
              <div hlmField>
                <label hlmLabel for="repay-source-account" class="text-xs text-mist-100">
                  Pay From Account ({{ activeIou.currency }})
                </label>
                <select
                  id="repay-source-account"
                  name="repaySourceAccount"
                  [ngModel]="sourceAccountId()"
                  (ngModelChange)="sourceAccountId.set($event)"
                  class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
                >
                  @for (acc of matchingAccounts(); track acc.id) {
                    <option [value]="acc.id">
                      {{ acc.name }} — {{ acc.balance_minor | minorCurrency: acc.currency }}
                    </option>
                  }
                </select>
              </div>

              <!-- Transaction PIN (sent in X-Transaction-Pin header) -->
              <div hlmField>
                <label hlmLabel for="repay-pin" class="text-xs text-mist-100">
                  4–6 Digit Transaction PIN
                </label>
                <input
                  hlmInput
                  id="repay-pin"
                  name="repayPin"
                  type="password"
                  inputmode="numeric"
                  autocomplete="off"
                  maxlength="6"
                  placeholder="••••"
                  [ngModel]="pin()"
                  (ngModelChange)="onPinChange($event)"
                  class="bg-jungle-850 border-jungle-700 text-center font-mono text-base tracking-[0.5em] text-mist-100"
                />
              </div>
            } @else {
              <!-- External Cash Reference -->
              <div hlmField>
                <label hlmLabel for="repay-ext-ref" class="text-xs text-mist-100">
                  Cash Receipt / Reference Note (Optional)
                </label>
                <input
                  hlmInput
                  id="repay-ext-ref"
                  name="repayExtRef"
                  type="text"
                  placeholder="Cash received in person"
                  [ngModel]="externalReference()"
                  (ngModelChange)="externalReference.set($event)"
                  class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
                />
              </div>
            }

            <div class="flex items-center justify-end gap-3 pt-1">
              <button
                hlmBtn
                type="button"
                variant="outline"
                (click)="close()"
                class="border-jungle-700 bg-jungle-850 text-mist-100"
              >
                Cancel
              </button>
              <button
                hlmBtn
                type="submit"
                [disabled]="!canSubmit()"
                class="bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
              >
                {{ submitting() ? 'Recording...' : 'Confirm Repayment' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
})
export class RepayIouModalComponent {
  readonly open = model<boolean>(false);
  readonly iou = input<IouRecord | null>(null);
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly confirmed = output<RepayIouSubmission>();

  protected readonly settlementMode = signal<RepaymentSettlementMode>('WALLET_TRANSFER');
  protected readonly amountMinor = signal(0);
  protected readonly sourceAccountId = signal('');
  protected readonly pin = signal('');
  protected readonly externalReference = signal('');

  protected readonly matchingAccounts = computed(() => {
    const target = this.iou();
    if (!target) return [];
    return this.accounts().filter((a) => a.type !== 'EXTERNAL' && a.currency === target.currency);
  });

  constructor() {
    effect(() => {
      const target = this.iou();
      if (target) {
        this.amountMinor.set(target.remaining_minor);
        this.settlementMode.set(target.direction === 'LENT' ? 'EXTERNAL_CASH' : 'WALLET_TRANSFER');
      }
    });

    effect(() => {
      const list = this.matchingAccounts();
      if (list.length > 0 && !list.some((a) => a.id === this.sourceAccountId())) {
        const main = list.find((a) => a.type === 'MAIN') ?? list[0];
        this.sourceAccountId.set(main.id);
      }
    });
  }

  protected readonly canSubmit = computed(() => {
    const target = this.iou();
    if (!target || this.submitting()) return false;
    if (this.amountMinor() <= 0 || this.amountMinor() > target.remaining_minor) return false;

    if (this.settlementMode() === 'WALLET_TRANSFER') {
      return !!this.sourceAccountId() && /^[0-9]{4,6}$/.test(this.pin());
    }
    return true;
  });

  protected onPinChange(raw: string): void {
    this.pin.set(raw.replace(/\D/g, '').slice(0, 6));
  }

  protected close(): void {
    this.pin.set('');
    this.open.set(false);
  }

  protected onSubmit(): void {
    const target = this.iou();
    if (!target || !this.canSubmit()) return;

    const mode = this.settlementMode();
    const payload: RepayIouSubmission['payload'] = {
      amount_minor: this.amountMinor(),
      settlement_mode: mode,
    };

    if (mode === 'WALLET_TRANSFER') {
      payload.source_account_id = this.sourceAccountId();
    } else if (this.externalReference().trim()) {
      payload.external_reference = this.externalReference().trim();
    }

    this.confirmed.emit({
      iouId: target.id,
      payload,
      pin: mode === 'WALLET_TRANSFER' ? this.pin() : undefined,
      idempotencyKey: crypto.randomUUID(),
    });

    this.pin.set('');
    this.externalReference.set('');
  }
}
