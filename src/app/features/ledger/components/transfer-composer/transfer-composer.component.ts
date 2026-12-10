import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw, lucideZap } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { WalletAccount } from '../account-card/account-card.component';

export type TransferMode = 'p2p' | 'internal' | 'expense' | 'income';

export interface TransferSubmission {
  payload: {
    source_account_id?: string;
    source_category_code?: string;
    destination_account_id?: string;
    destination_handle?: string;
    destination_category_code?: string;
    amount_minor: number;
    currency: 'KES' | 'USD';
    reference: string;
  };
  pin: string;
  idempotencyKey: string;
}

@Component({
  selector: 'app-transfer-composer',
  standalone: true,
  imports: [
    FormsModule,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmFieldImports,
    HlmBadgeImports,
    MoneyInputComponent,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideZap, lucideRefreshCw })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideZap" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">New Double-Entry Transfer</h2>
        </div>

        <!-- Transfer Mode Switcher -->
        <div class="flex rounded-md border border-jungle-700 bg-jungle-850 p-0.5 text-[11px]">
          <button
            type="button"
            (click)="setMode('p2p')"
            [class]="
              mode() === 'p2p'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            P2P
          </button>
          <button
            type="button"
            (click)="setMode('internal')"
            [class]="
              mode() === 'internal'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            Internal
          </button>
          <button
            type="button"
            (click)="setMode('expense')"
            [class]="
              mode() === 'expense'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            Expense
          </button>
          <button
            type="button"
            (click)="setMode('income')"
            [class]="
              mode() === 'income'
                ? 'rounded bg-canopy-500 px-2 py-1 font-semibold text-mist-100'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            Income
          </button>
        </div>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Source & Destination Row -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          @if (mode() === 'income') {
            <div hlmField>
              <label hlmLabel for="income-category" class="text-xs text-mist-100">
                Source Category Code
              </label>
              <input
                hlmInput
                id="income-category"
                name="incomeCategory"
                type="text"
                placeholder="SALARY"
                [ngModel]="categoryCode()"
                (ngModelChange)="categoryCode.set($event.toUpperCase())"
                class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 placeholder:text-mist-600"
              />
            </div>

            <div hlmField>
              <label hlmLabel for="income-account" class="text-xs text-mist-100">
                Destination Account
              </label>
              <select
                id="income-account"
                name="incomeAccount"
                [ngModel]="selectedAccountId()"
                (ngModelChange)="selectedAccountId.set($event)"
                class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
              >
                @for (acc of accounts(); track acc.id) {
                  <option [value]="acc.id">
                    {{ acc.name }} ({{ acc.type }}) — {{ acc.balance_minor | minorCurrency: acc.currency }}
                  </option>
                }
              </select>
            </div>
          } @else {
            <div hlmField>
              <label hlmLabel for="source-account" class="text-xs text-mist-100">
                Source Account
              </label>
              <select
                id="source-account"
                name="sourceAccount"
                [ngModel]="selectedAccountId()"
                (ngModelChange)="selectedAccountId.set($event)"
                class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
              >
                @for (acc of accounts(); track acc.id) {
                  <option [value]="acc.id">
                    {{ acc.name }} — {{ acc.balance_minor | minorCurrency: acc.currency }}
                  </option>
                }
              </select>
            </div>

            <div hlmField>
              <label hlmLabel for="dest-input" class="text-xs text-mist-100">
                @switch (mode()) {
                  @case ('p2p') {
                    Recipient (@handle)
                  }
                  @case ('internal') {
                    Destination Account
                  }
                  @case ('expense') {
                    Expense Category Code
                  }
                }
              </label>

              @if (mode() === 'internal') {
                <select
                  id="dest-input"
                  name="destAccount"
                  [ngModel]="destinationValue()"
                  (ngModelChange)="destinationValue.set($event)"
                  class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
                >
                  <option value="" disabled>Select target account</option>
                  @for (acc of destinationAccounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} ({{ acc.type }})</option>
                  }
                </select>
              } @else if (mode() === 'expense') {
                <input
                  hlmInput
                  id="dest-input"
                  name="destCategory"
                  type="text"
                  placeholder="FOOD"
                  [ngModel]="categoryCode()"
                  (ngModelChange)="categoryCode.set($event.toUpperCase())"
                  class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 placeholder:text-mist-600"
                />
              } @else {
                <input
                  hlmInput
                  id="dest-input"
                  name="destHandle"
                  type="text"
                  placeholder="@sarah.pay"
                  [ngModel]="destinationValue()"
                  (ngModelChange)="destinationValue.set($event)"
                  class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
                />
              }
            </div>
          }
        </div>

        <!-- Amount Input -->
        <div hlmField>
          <label hlmLabel for="transfer-amount" class="text-xs text-mist-100">Amount</label>
          <app-money-input
            inputId="transfer-amount"
            [currency]="activeCurrency()"
            [(minorUnits)]="amountMinor"
          />
        </div>

        <div hlmField>
          <label hlmLabel for="tx-note" class="text-xs text-mist-100">Reference</label>
          <input
            hlmInput
            id="tx-note"
            name="txNote"
            type="text"
            [placeholder]="mode() === 'income' ? 'December salary' : 'Rent contribution'"
            [ngModel]="note()"
            (ngModelChange)="note.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <!-- Live Double-Entry Posting Preview -->
        <div
          class="rounded-lg border border-jungle-700 bg-jungle-850/80 p-3.5 space-y-1.5 font-mono text-xs"
        >
          <div class="flex items-center justify-between">
            <span class="font-sans font-semibold text-mist-100"
              >Visual Double-Entry Posting Preview</span
            >
            <span
              hlmBadge
              variant="outline"
              class="border-jungle-600 bg-jungle-900 text-mint-300 text-[10px]"
            >
              ∑DEBITS == ∑CREDITS
            </span>
          </div>
          <p class="text-[11px] text-mist-400">
            Balanced Postings: DEBITS ({{ amountMinor() | minorCurrency: activeCurrency() }}) ==
            CREDITS ({{ amountMinor() | minorCurrency: activeCurrency() }})
          </p>
          <div class="pt-1 space-y-1 text-[11px]">
            <div class="flex items-center justify-between text-canopy-400">
              <span>• DEBIT: {{ debitLegLabel() }}</span>
              <span>+{{ amountMinor() | minorCurrency: activeCurrency() }}</span>
            </div>
            <div class="flex items-center justify-between text-mist-400">
              <span>• CREDIT: {{ creditLegLabel() }}</span>
              <span>-{{ amountMinor() | minorCurrency: activeCurrency() }}</span>
            </div>
          </div>
        </div>

        <!-- Idempotency-Key & Transaction PIN -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel class="text-xs text-mist-100">Idempotency-Key</label>
            <div
              class="flex items-center justify-between rounded-md border border-jungle-700 bg-jungle-850 px-3 h-9 font-mono text-[11px] text-mist-400"
            >
              <span class="truncate">idmp_{{ idempotencyKey().slice(0, 12) }}...</span>
              <button
                type="button"
                (click)="regenerateIdempotencyKey()"
                title="Rotate Idempotency-Key"
                class="text-mist-400 hover:text-mint-300 ml-2 shrink-0"
              >
                <ng-icon name="lucideRefreshCw" />
              </button>
            </div>
          </div>

          <div hlmField>
            <label hlmLabel for="composer-pin" class="text-xs text-mist-100">Transaction PIN</label>
            <input
              hlmInput
              id="composer-pin"
              name="composerPin"
              type="password"
              inputmode="numeric"
              autocomplete="off"
              maxlength="6"
              placeholder="••••"
              [ngModel]="pin()"
              (ngModelChange)="onPinChange($event)"
              class="bg-jungle-850 border-jungle-700 font-mono tracking-[0.4em] text-mist-100"
            />
          </div>
        </div>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
        >
          {{
            submitting()
              ? 'Committing Double-Entry...'
              : mode() === 'income'
                ? 'Record Income (PIN Verified)'
                : 'Execute Transfer (PIN Verified)'
          }}
        </button>
      </form>
    </section>
  `,
})
export class TransferComposerComponent {
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<TransferSubmission>();

  protected readonly mode = signal<TransferMode>('p2p');
  protected readonly selectedAccountId = signal<string>('');
  protected readonly destinationValue = signal<string>('');
  protected readonly categoryCode = signal<string>('');
  protected readonly amountMinor = signal<number>(0);
  protected readonly note = signal<string>('');
  protected readonly pin = signal<string>('');
  protected readonly idempotencyKey = signal<string>(crypto.randomUUID());

  constructor() {
    effect(() => {
      const list = this.accounts();
      if (list.length > 0 && !this.selectedAccountId()) {
        const main = list.find((a) => a.type === 'MAIN') ?? list[0];
        this.selectedAccountId.set(main.id);
      }
    });
  }

  protected readonly selectedAccount = computed(() =>
    this.accounts().find((a) => a.id === this.selectedAccountId()),
  );

  protected readonly activeCurrency = computed<'KES' | 'USD'>(
    () => this.selectedAccount()?.currency ?? 'KES',
  );

  protected readonly destinationAccounts = computed(() =>
    this.accounts().filter((a) => a.id !== this.selectedAccountId()),
  );

  protected readonly debitLegLabel = computed(() => {
    const account = this.selectedAccount();
    if (this.mode() === 'income') {
      return account ? `${account.name} (${account.type})` : 'Destination Account';
    }
    if (this.mode() === 'expense') return this.categoryCode().trim() || 'EXPENSE_CATEGORY';
    if (this.mode() === 'internal') {
      const target = this.accounts().find((a) => a.id === this.destinationValue());
      return target ? `${target.name} (${target.type})` : 'Destination Account';
    }
    return this.destinationValue().trim() || '@recipient';
  });

  protected readonly creditLegLabel = computed(() => {
    if (this.mode() === 'income') {
      return this.categoryCode().trim() || 'INCOME_CATEGORY';
    }
    const account = this.selectedAccount();
    return account ? `${account.name} (${account.type})` : 'Source Account';
  });

  protected readonly canSubmit = computed(
    () =>
      !this.submitting() &&
      !!this.selectedAccountId() &&
      this.amountMinor() > 0 &&
      /^[0-9]{4,6}$/.test(this.pin()) &&
      (this.mode() === 'income' || this.mode() === 'expense'
        ? !!this.categoryCode().trim()
        : !!this.destinationValue().trim()),
  );

  protected setMode(mode: TransferMode): void {
    this.mode.set(mode);
    this.destinationValue.set('');
    this.categoryCode.set(mode === 'income' ? 'SALARY' : mode === 'expense' ? 'FOOD' : '');
  }

  protected onPinChange(raw: string): void {
    this.pin.set(raw.replace(/\D/g, '').slice(0, 6));
  }

  protected regenerateIdempotencyKey(): void {
    this.idempotencyKey.set(crypto.randomUUID());
  }

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const categoryCode = this.categoryCode().trim();
    const destination = this.destinationValue().trim();
    const accountId = this.selectedAccountId();
    const common = {
      amount_minor: this.amountMinor(),
      currency: this.activeCurrency(),
      reference: this.note().trim(),
    };

    const payload: TransferSubmission['payload'] =
      this.mode() === 'income'
        ? {
            ...common,
            source_category_code: categoryCode,
            destination_account_id: accountId,
          }
        : this.mode() === 'expense'
          ? {
              ...common,
              source_account_id: accountId,
              destination_category_code: categoryCode,
            }
          : this.mode() === 'internal'
            ? {
                ...common,
                source_account_id: accountId,
                destination_account_id: destination,
              }
            : {
                ...common,
                source_account_id: accountId,
                destination_handle: destination.replace(/^@/, ''),
              };

    this.submitted.emit({
      payload,
      pin: this.pin(),
      idempotencyKey: this.idempotencyKey(),
    });

    // Clear sensitive PIN and rotate idempotency key for the next transfer
    this.pin.set('');
    this.amountMinor.set(0);
    this.note.set('');
    this.regenerateIdempotencyKey();
  }
}
