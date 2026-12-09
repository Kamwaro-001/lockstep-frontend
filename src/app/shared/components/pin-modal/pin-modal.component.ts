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
import { lucideKeyRound, lucideShieldAlert } from '@ng-icons/lucide';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';

@Component({
  selector: 'app-pin-modal',
  standalone: true,
  imports: [
    FormsModule,
    NgIcon,
    BrnDialogImports,
    HlmDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideIcons({ lucideKeyRound, lucideShieldAlert })],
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
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-jungle-850 border border-jungle-700 text-canopy-400"
            >
              <ng-icon name="lucideKeyRound" />
            </div>
            <div>
              <h3 hlmDialogTitle class="text-base font-semibold text-mist-100">{{ title() }}</h3>
              <p hlmDialogDescription class="text-xs text-mist-400">{{ description() }}</p>
            </div>
          </div>
        </hlm-dialog-header>

        <form (ngSubmit)="onConfirm()" class="space-y-4 pt-2">
          <div class="space-y-2">
            <label hlmLabel for="tx-pin" class="text-xs text-mist-100">
              4–6 Digit Transaction PIN
            </label>
            <input
              hlmInput
              id="tx-pin"
              name="txPin"
              type="password"
              inputmode="numeric"
              autocomplete="off"
              maxlength="6"
              placeholder="••••"
              [ngModel]="pin()"
              (ngModelChange)="onPinInput($event)"
              class="bg-jungle-850 border-jungle-700 text-center font-mono text-lg tracking-[0.5em] text-mist-100"
            />
          </div>

          <div
            class="flex items-center gap-2 rounded-md border border-jungle-700/80 bg-jungle-850/70 px-3 py-2 text-[11px] text-mist-400"
          >
            <ng-icon name="lucideShieldAlert" class="text-canopy-400 shrink-0" />
            <span
              >Sent once via <code class="text-mint-300">X-Transaction-Pin</code> header and never
              cached.</span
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
              [disabled]="!isValid()"
              class="bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
            >
              {{ confirmLabel() }}
            </button>
          </hlm-dialog-footer>
        </form>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class PinModalComponent {
  readonly open = model<boolean>(false);
  readonly title = input<string>('Authorize Transaction');
  readonly description = input<string>('Enter your transaction PIN to sign this ledger mutation.');
  readonly confirmLabel = input<string>('Confirm & Sign');

  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  protected readonly pin = signal('');
  protected readonly isValid = computed(() => /^[0-9]{4,6}$/.test(this.pin()));

  protected onPinInput(raw: string): void {
    this.pin.set(raw.replace(/\D/g, '').slice(0, 6));
  }

  protected onConfirm(): void {
    if (!this.isValid()) return;
    const value = this.pin();
    this.pin.set('');
    this.open.set(false);
    this.confirmed.emit(value);
  }

  protected onCancel(): void {
    this.pin.set('');
    this.open.set(false);
    this.cancelled.emit();
  }
}
