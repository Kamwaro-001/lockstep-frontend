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
import { lucideHandCoins, lucideLink2 } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';

export type IouDirection = 'LENT' | 'BORROWED';
export type CounterpartyType = 'handle' | 'external';

export interface CreateIouPayload {
  direction: IouDirection;
  counterparty_handle?: string;
  external_name?: string;
  amount_minor: number;
  currency: 'KES' | 'USD';
  title?: string;
  notes?: string;
  due_at?: string;
  generate_payment_link?: boolean;
  destination_account_id?: string;
}

@Component({
  selector: 'app-create-iou-card',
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
  ],
  providers: [provideIcons({ lucideHandCoins, lucideLink2 })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideHandCoins" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Record IOU / Loan</h2>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
        >
          {{ direction() === 'LENT' ? 'RECEIVABLE' : 'PAYABLE' }}
        </span>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Direction Switcher -->
        <div hlmField>
          <label hlmLabel class="text-xs text-mist-100">Direction (Your Perspective)</label>
          <div
            class="grid grid-cols-2 rounded-md border border-jungle-700 bg-jungle-850 p-1 text-xs"
          >
            <button
              type="button"
              (click)="setDirection('LENT')"
              [class]="
                direction() === 'LENT'
                  ? 'rounded bg-canopy-500 py-1.5 font-semibold text-mist-100'
                  : 'py-1.5 text-mist-400 hover:text-mist-100'
              "
            >
              I Lent Money
            </button>
            <button
              type="button"
              (click)="setDirection('BORROWED')"
              [class]="
                direction() === 'BORROWED'
                  ? 'rounded bg-amber-500/80 py-1.5 font-semibold text-jungle-950'
                  : 'py-1.5 text-mist-400 hover:text-mist-100'
              "
            >
              I Borrowed Money
            </button>
          </div>
        </div>

        <!-- Counterparty Type & Identifier -->
        <div hlmField>
          <div class="flex items-center justify-between">
            <label hlmLabel for="iou-counterparty" class="text-xs text-mist-100">
              {{
                counterpartyType() === 'handle' ? 'Counterparty @Handle' : 'External Person Name'
              }}
            </label>
            <div class="flex rounded-md border border-jungle-700 bg-jungle-850 p-0.5 text-[11px]">
              <button
                type="button"
                (click)="counterpartyType.set('handle')"
                [class]="
                  counterpartyType() === 'handle'
                    ? 'rounded bg-jungle-800 px-2 py-0.5 font-medium text-mint-300'
                    : 'px-2 py-0.5 text-mist-400 hover:text-mist-100'
                "
              >
                @Handle
              </button>
              <button
                type="button"
                (click)="counterpartyType.set('external')"
                [class]="
                  counterpartyType() === 'external'
                    ? 'rounded bg-jungle-800 px-2 py-0.5 font-medium text-mint-300'
                    : 'px-2 py-0.5 text-mist-400 hover:text-mist-100'
                "
              >
                Off-App Name
              </button>
            </div>
          </div>

          <input
            hlmInput
            id="iou-counterparty"
            name="iouCounterparty"
            type="text"
            required
            [placeholder]="counterpartyType() === 'handle' ? '@sam' : 'Alex'"
            [ngModel]="counterpartyValue()"
            (ngModelChange)="counterpartyValue.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <!-- Currency & Amount -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div hlmField>
            <label hlmLabel for="iou-currency" class="text-xs text-mist-100">Currency</label>
            <select
              id="iou-currency"
              name="iouCurrency"
              [ngModel]="currency()"
              (ngModelChange)="onCurrencyChange($event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 font-mono text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              <option value="KES">KES</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <div hlmField class="sm:col-span-2">
            <label hlmLabel for="iou-amount" class="text-xs text-mist-100">Principal Amount</label>
            <app-money-input
              inputId="iou-amount"
              [currency]="currency()"
              [(minorUnits)]="amountMinor"
            />
          </div>
        </div>

        <!-- Title & Due Date -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div hlmField>
            <label hlmLabel for="iou-title" class="text-xs text-mist-100">Title</label>
            <input
              hlmInput
              id="iou-title"
              name="iouTitle"
              type="text"
              placeholder="Shared rent"
              [ngModel]="title()"
              (ngModelChange)="title.set($event)"
              class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="iou-due" class="text-xs text-mist-100">Due Date (Optional)</label>
            <input
              hlmInput
              id="iou-due"
              name="iouDue"
              type="date"
              [ngModel]="dueDate()"
              (ngModelChange)="dueDate.set($event)"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
            />
          </div>
        </div>

        <!-- Notes -->
        <div hlmField>
          <label hlmLabel for="iou-notes" class="text-xs text-mist-100">Notes (Optional)</label>
          <input
            hlmInput
            id="iou-notes"
            name="iouNotes"
            type="text"
            placeholder="January rent balance"
            [ngModel]="notes()"
            (ngModelChange)="notes.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <!-- Payment Link Option (LENT only) -->
        @if (direction() === 'LENT') {
          <div class="rounded-lg border border-jungle-700 bg-jungle-850/80 p-3.5 space-y-3">
            <label class="flex items-center justify-between cursor-pointer select-none">
              <span class="flex items-center gap-2 text-xs font-medium text-mist-100">
                <ng-icon name="lucideLink2" class="text-canopy-400" />
                Generate one-click payment link
              </span>
              <input
                type="checkbox"
                name="genIouLink"
                [ngModel]="generatePaymentLink()"
                (ngModelChange)="generatePaymentLink.set($event)"
                class="rounded border-jungle-600 bg-jungle-900 text-canopy-500"
              />
            </label>

            @if (generatePaymentLink()) {
              <div hlmField>
                <label hlmLabel for="iou-dest-account" class="text-[11px] text-mist-400">
                  Settlement Destination Account ({{ currency() }})
                </label>
                <select
                  id="iou-dest-account"
                  name="iouDestAccount"
                  [ngModel]="destinationAccountId()"
                  (ngModelChange)="destinationAccountId.set($event)"
                  class="h-8 w-full rounded-md border border-jungle-700 bg-jungle-900 px-2.5 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
                >
                  @for (acc of matchingAccounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} ({{ acc.type }})</option>
                  }
                </select>
              </div>
            }
          </div>
        }

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
        >
          {{ submitting() ? 'Recording IOU...' : 'Create IOU Record' }}
        </button>
      </form>
    </section>
  `,
})
export class CreateIouCardComponent {
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreateIouPayload>();

  protected readonly direction = signal<IouDirection>('LENT');
  protected readonly counterpartyType = signal<CounterpartyType>('handle');
  protected readonly counterpartyValue = signal('');
  protected readonly currency = signal<'KES' | 'USD'>('KES');
  protected readonly amountMinor = signal(0);
  protected readonly title = signal('');
  protected readonly dueDate = signal('');
  protected readonly notes = signal('');
  protected readonly generatePaymentLink = signal(true);
  protected readonly destinationAccountId = signal('');

  protected readonly matchingAccounts = computed(() =>
    this.accounts().filter((a) => a.type !== 'EXTERNAL' && a.currency === this.currency()),
  );

  constructor() {
    effect(() => {
      const list = this.matchingAccounts();
      if (list.length > 0 && !list.some((a) => a.id === this.destinationAccountId())) {
        const main = list.find((a) => a.type === 'MAIN') ?? list[0];
        this.destinationAccountId.set(main.id);
      }
    });
  }

  protected readonly canSubmit = computed(
    () =>
      !this.submitting() &&
      !!this.counterpartyValue().trim() &&
      this.amountMinor() > 0 &&
      (this.direction() === 'BORROWED' ||
        !this.generatePaymentLink() ||
        !!this.destinationAccountId()),
  );

  protected setDirection(dir: IouDirection): void {
    this.direction.set(dir);
    if (dir === 'BORROWED') {
      this.generatePaymentLink.set(false);
    }
  }

  protected onCurrencyChange(next: 'KES' | 'USD'): void {
    this.currency.set(next);
  }

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreateIouPayload = {
      direction: this.direction(),
      amount_minor: this.amountMinor(),
      currency: this.currency(),
    };

    if (this.counterpartyType() === 'handle') {
      payload.counterparty_handle = this.counterpartyValue().trim();
    } else {
      payload.external_name = this.counterpartyValue().trim();
    }

    if (this.title().trim()) payload.title = this.title().trim();
    if (this.notes().trim()) payload.notes = this.notes().trim();
    if (this.dueDate()) payload.due_at = `${this.dueDate()}T00:00:00Z`;

    if (this.direction() === 'LENT') {
      payload.generate_payment_link = this.generatePaymentLink();
      if (this.generatePaymentLink() && this.destinationAccountId()) {
        payload.destination_account_id = this.destinationAccountId();
      }
    }

    this.submitted.emit(payload);
    this.counterpartyValue.set('');
    this.amountMinor.set(0);
    this.title.set('');
    this.notes.set('');
  }
}
