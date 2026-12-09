import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRotateCcw, lucideShieldAlert } from '@ng-icons/lucide';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { LedgerHistoryItem } from '../ledger-history-table/ledger-history-table.component';

export interface ReverseTxSubmission {
  transactionId: string;
  reason: string;
  pin: string;
}

@Component({
  selector: 'app-reverse-tx-modal',
  standalone: true,
  imports: [
    FormsModule,
    NgIcon,
    BrnDialogImports,
    HlmDialogImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideRotateCcw, lucideShieldAlert })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-dialog [state]="open() ? 'open' : 'closed'" (closed)="onCancel()">
      <hlm-dialog-content
        *brnDialogContent="let ctx"
        class="bg-jungle-900 border-jungle-700 text-mist-100 sm:max-w-md"
      >
        <hlm-dialog-header>
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3D1F1D] border border-[#6E332F] text-[#F87171]"
            >
              <ng-icon name="lucideRotateCcw" />
            </div>
            <div>
              <h3 hlmDialogTitle class="text-base font-semibold text-mist-100">
                Reverse [Void] Settled Transaction
              </h3>
              <p hlmDialogDescription class="text-xs text-mist-400">
                Posts an immutable compensating entry. A transaction can be voided once.
              </p>
            </div>
          </div>
        </hlm-dialog-header>

        @if (transaction(); as tx) {
          <div class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-3 space-y-1 text-xs">
            <div class="flex items-center justify-between font-mono">
              <span class="text-mint-300">{{ tx.tx_id }}</span>
              <span data-money class="font-semibold text-mist-100">
                {{ tx.amount_minor | minorCurrency: tx.currency }}
              </span>
            </div>
            <p class="text-mist-400 truncate">{{ tx.note || tx.type_label }}</p>
          </div>
        }

        <form (ngSubmit)="onConfirm()" class="space-y-4 pt-1">
          <div hlmField>
            <label hlmLabel for="reverse-reason" class="text-xs text-mist-100"
              >Reversal Reason</label
            >
            <input
              hlmInput
              id="reverse-reason"
              name="reverseReason"
              type="text"
              required
              placeholder="e.g., Duplicate transfer or incorrect recipient"
              [ngModel]="reason()"
              (ngModelChange)="reason.set($event)"
              class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="reverse-pin" class="text-xs text-mist-100">
              4–6 Digit Transaction PIN
            </label>
            <input
              hlmInput
              id="reverse-pin"
              name="reversePin"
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

          <div
            class="flex items-center gap-2 rounded-md border border-jungle-700/80 bg-jungle-850/70 px-3 py-2 text-[11px] text-mist-400"
          >
            <ng-icon name="lucideShieldAlert" class="text-[#F87171] shrink-0" />
            <span
              >Attaches <code class="text-mint-300">Idempotency-Key</code> and
              <code class="text-mint-300">X-Transaction-Pin</code>.</span
            >
          </div>

          <hlm-dialog-footer class="gap-2 sm:justify-end">
            <button
              hlmBtn
              type="button"
              variant="outline"
              (click)="onCancel()"
              class="border-jungle-700 bg-jungle-850 text-mist-100 hover:bg-jungle-800"
            >
              Cancel
            </button>
            <button
              hlmBtn
              type="submit"
              [disabled]="!canSubmit()"
              class="bg-[#7F1D1D] hover:bg-[#991B1B] text-[#FCA5A5] font-semibold"
            >
              {{ submitting() ? 'Reversing...' : 'Confirm Void' }}
            </button>
          </hlm-dialog-footer>
        </form>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class ReverseTxModalComponent {
  readonly open = model<boolean>(false);
  readonly transaction = input<LedgerHistoryItem | null>(null);
  readonly submitting = input<boolean>(false);

  readonly confirmed = output<ReverseTxSubmission>();

  protected readonly reason = signal('');
  protected readonly pin = signal('');

  protected readonly canSubmit = computed(
    () =>
      !this.submitting() &&
      !!this.transaction() &&
      this.reason().trim().length >= 3 &&
      /^[0-9]{4,6}$/.test(this.pin()),
  );

  protected onPinChange(raw: string): void {
    this.pin.set(raw.replace(/\D/g, '').slice(0, 6));
  }

  protected onConfirm(): void {
    const tx = this.transaction();
    if (!this.canSubmit() || !tx) return;

    this.confirmed.emit({
      transactionId: tx.tx_id,
      reason: this.reason().trim(),
      pin: this.pin(),
    });

    this.reason.set('');
    this.pin.set('');
  }

  protected onCancel(): void {
    this.reason.set('');
    this.pin.set('');
    this.open.set(false);
  }
}
