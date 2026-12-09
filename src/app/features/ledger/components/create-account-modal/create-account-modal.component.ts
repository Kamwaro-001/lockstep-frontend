import { ChangeDetectionStrategy, Component, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLandmark, lucideVault } from '@ng-icons/lucide';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';

export interface CreateAccountPayload {
  name: string;
  type: 'VAULT' | 'EXTERNAL';
  currency: 'KES' | 'USD';
}

@Component({
  selector: 'app-create-account-modal',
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
  ],
  providers: [provideIcons({ lucideVault, lucideLandmark })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-dialog [state]="open() ? 'open' : 'closed'" (closed)="onClose()">
      <hlm-dialog-content
        *brnDialogContent="let ctx"
        class="bg-jungle-900 border-jungle-700 text-mist-100 sm:max-w-md"
      >
        <hlm-dialog-header>
          <h3 hlmDialogTitle class="text-base font-semibold text-mist-100">
            Open Account / Savings Vault
          </h3>
          <p hlmDialogDescription class="text-xs text-mist-400">
            Creates a new zero-balance ledger account under your chart of accounts.
          </p>
        </hlm-dialog-header>

        <form (ngSubmit)="onSubmit()" class="space-y-4 pt-2">
          <!-- Account Type Toggle -->
          <div hlmField>
            <label hlmLabel class="text-xs text-mist-100">Account Type</label>
            <div class="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                (click)="accountType.set('VAULT')"
                [class]="
                  accountType() === 'VAULT'
                    ? 'flex items-center gap-2 rounded-lg border border-canopy-400 bg-jungle-800 p-3 text-left text-xs font-semibold text-mint-300'
                    : 'flex items-center gap-2 rounded-lg border border-jungle-700 bg-jungle-850 p-3 text-left text-xs text-mist-400 hover:text-mist-100'
                "
              >
                <ng-icon name="lucideVault" class="text-base shrink-0" />
                <div>
                  <p>Savings Vault</p>
                  <p class="text-[10px] font-normal text-mist-400">Goal / reserve</p>
                </div>
              </button>

              <button
                type="button"
                (click)="accountType.set('EXTERNAL')"
                [class]="
                  accountType() === 'EXTERNAL'
                    ? 'flex items-center gap-2 rounded-lg border border-canopy-400 bg-jungle-800 p-3 text-left text-xs font-semibold text-mint-300'
                    : 'flex items-center gap-2 rounded-lg border border-jungle-700 bg-jungle-850 p-3 text-left text-xs text-mist-400 hover:text-mist-100'
                "
              >
                <ng-icon name="lucideLandmark" class="text-base shrink-0" />
                <div>
                  <p>External</p>
                  <p class="text-[10px] font-normal text-mist-400">Cash / Bank / M-Pesa</p>
                </div>
              </button>
            </div>
          </div>

          <!-- Account Name -->
          <div hlmField>
            <label hlmLabel for="account-name" class="text-xs text-mist-100">Account Name</label>
            <input
              hlmInput
              id="account-name"
              name="accountName"
              type="text"
              required
              [placeholder]="
                accountType() === 'VAULT' ? 'e.g., Emergency Fund' : 'e.g., Cash Wallet'
              "
              [ngModel]="name()"
              (ngModelChange)="name.set($event)"
              class="bg-jungle-850 border-jungle-700 text-mist-100 placeholder:text-mist-600"
            />
          </div>

          <!-- Currency -->
          <div hlmField>
            <label hlmLabel class="text-xs text-mist-100">Currency</label>
            <div class="grid grid-cols-2 rounded-md border border-jungle-700 bg-jungle-850 p-1">
              <button
                type="button"
                (click)="currency.set('KES')"
                [class]="
                  currency() === 'KES'
                    ? 'rounded bg-canopy-500 py-1.5 text-xs font-semibold text-mist-100'
                    : 'rounded py-1.5 text-xs text-mist-400 hover:text-mist-100'
                "
              >
                KES
              </button>
              <button
                type="button"
                (click)="currency.set('USD')"
                [class]="
                  currency() === 'USD'
                    ? 'rounded bg-canopy-500 py-1.5 text-xs font-semibold text-mist-100'
                    : 'rounded py-1.5 text-xs text-mist-400 hover:text-mist-100'
                "
              >
                USD
              </button>
            </div>
          </div>

          <hlm-dialog-footer class="gap-2 pt-2 sm:justify-end">
            <button
              hlmBtn
              type="button"
              variant="outline"
              (click)="onClose()"
              class="border-jungle-700 bg-jungle-850 text-mist-100 hover:bg-jungle-800"
            >
              Cancel
            </button>
            <button
              hlmBtn
              type="submit"
              [disabled]="!name().trim() || submitting()"
              class="bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
            >
              {{ submitting() ? 'Creating...' : 'Create Account' }}
            </button>
          </hlm-dialog-footer>
        </form>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class CreateAccountModalComponent {
  readonly open = model<boolean>(false);
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreateAccountPayload>();

  protected readonly accountType = signal<'VAULT' | 'EXTERNAL'>('VAULT');
  protected readonly name = signal('');
  protected readonly currency = signal<'KES' | 'USD'>('KES');

  protected onSubmit(): void {
    const trimmed = this.name().trim();
    if (!trimmed) return;
    this.submitted.emit({
      name: trimmed,
      type: this.accountType(),
      currency: this.currency(),
    });
    this.name.set('');
  }

  protected onClose(): void {
    this.name.set('');
    this.open.set(false);
  }
}
