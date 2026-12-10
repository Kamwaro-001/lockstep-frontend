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
import { lucideLink2, lucideSparkles } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';

export interface CreatePaymentLinkPayload {
  destination_account_id: string;
  title: string;
  amount_minor?: number;
  max_uses?: number;
  expires_in_seconds: number;
}

@Component({
  selector: 'app-create-link-card',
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
  providers: [provideIcons({ lucideLink2, lucideSparkles })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Create Payment Link</h2>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
        >
          BASE62 // /p/{{ '{' }}code{{ '}' }}
        </span>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Destination Account -->
        <div hlmField>
          <label hlmLabel for="link-dest-account" class="text-xs text-mist-100">
            Destination Account (Inherits Currency)
          </label>
          <select
            id="link-dest-account"
            name="linkDestAccount"
            required
            [disabled]="selectableAccounts().length === 0"
            [ngModel]="destinationAccountId()"
            (ngModelChange)="destinationAccountId.set($event)"
            class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
          >
            <option value="" disabled>Select destination account</option>
            @for (acc of selectableAccounts(); track acc.id) {
              <option [value]="acc.id">{{ acc.name }} ({{ acc.type }} · {{ acc.currency }})</option>
            }
          </select>
        </div>

        <!-- Title -->
        <div hlmField>
          <label hlmLabel for="link-title" class="text-xs text-mist-100">Title / Memo</label>
          <input
            hlmInput
            id="link-title"
            name="linkTitle"
            type="text"
            required
            placeholder="Invoice 1042 or Coffee Split"
            [ngModel]="title()"
            (ngModelChange)="title.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <!-- Fixed vs Open Amount Mode -->
        <div hlmField>
          <div class="flex items-center justify-between">
            <label hlmLabel class="text-xs text-mist-100">Pricing Mode</label>
            <div class="flex rounded-md border border-jungle-700 bg-jungle-850 p-0.5 text-[11px]">
              <button
                type="button"
                (click)="isOpenAmount.set(false)"
                [class]="
                  !isOpenAmount()
                    ? 'rounded bg-canopy-500 px-2.5 py-1 font-semibold text-mist-100'
                    : 'px-2.5 py-1 text-mist-400 hover:text-mist-100'
                "
              >
                Fixed Amount
              </button>
              <button
                type="button"
                (click)="isOpenAmount.set(true)"
                [class]="
                  isOpenAmount()
                    ? 'rounded bg-canopy-500 px-2.5 py-1 font-semibold text-mist-100'
                    : 'px-2.5 py-1 text-mist-400 hover:text-mist-100'
                "
              >
                Open Amount
              </button>
            </div>
          </div>

          @if (!isOpenAmount()) {
            <app-money-input
              inputId="link-amount"
              [currency]="activeCurrency()"
              [(minorUnits)]="amountMinor"
            />
          } @else {
            <div
              class="rounded-md border border-dashed border-jungle-700 bg-jungle-850/70 px-3 py-2.5 text-xs text-mist-400"
            >
              Payer enters any positive
              <span class="font-mono text-mint-300">{{ activeCurrency() }}</span> amount at
              checkout.
            </div>
          }
        </div>

        <!-- Max Uses & Expiry -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <div class="flex items-center justify-between">
              <label hlmLabel for="link-max-uses" class="text-xs text-mist-100">Max Uses</label>
              <label class="flex items-center gap-1.5 text-[11px] text-mist-400 cursor-pointer">
                <input
                  type="checkbox"
                  [ngModel]="unlimitedUses()"
                  (ngModelChange)="unlimitedUses.set($event)"
                  name="unlimitedUses"
                  class="rounded border-jungle-600 bg-jungle-850 text-canopy-500"
                />
                Unlimited
              </label>
            </div>

            <input
              hlmInput
              id="link-max-uses"
              name="linkMaxUses"
              type="number"
              min="1"
              step="1"
              required
              [disabled]="unlimitedUses()"
              [ngModel]="maxUses()"
              (ngModelChange)="maxUses.set(+$event)"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 disabled:opacity-50"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="link-expiry" class="text-xs text-mist-100">Expires In</label>
            <select
              id="link-expiry"
              name="linkExpiry"
              [ngModel]="expiresInSeconds()"
              (ngModelChange)="expiresInSeconds.set(+$event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 font-mono text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              <option [value]="900">15 minutes (900s)</option>
              <option [value]="3600">1 hour (3600s)</option>
              <option [value]="86400">24 hours (86400s)</option>
              <option [value]="604800">7 days (604800s)</option>
              <option [value]="2592000">30 days (2592000s)</option>
            </select>
          </div>
        </div>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold gap-2"
        >
          <ng-icon name="lucideSparkles" />
          {{ submitting() ? 'Minting Short Link...' : 'Generate Payment Link' }}
        </button>
      </form>
    </section>
  `,
})
export class CreateLinkCardComponent {
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreatePaymentLinkPayload>();

  protected readonly destinationAccountId = signal('');
  protected readonly title = signal('');
  protected readonly isOpenAmount = signal(false);
  protected readonly amountMinor = signal(0);
  protected readonly unlimitedUses = signal(false);
  protected readonly maxUses = signal(1);
  protected readonly expiresInSeconds = signal(86400);

  protected readonly selectableAccounts = computed(() => this.accounts());

  constructor() {
    effect(() => {
      const list = this.selectableAccounts();
      const selectedId = this.destinationAccountId();
      if (!list.some((account) => account.id === selectedId)) {
        const main = list.find((account) => account.type === 'MAIN') ?? list[0];
        this.destinationAccountId.set(main?.id ?? '');
      }
    });
  }

  protected readonly activeCurrency = computed<'KES' | 'USD'>(() => {
    const acc = this.selectableAccounts().find((a) => a.id === this.destinationAccountId());
    return acc?.currency ?? 'KES';
  });

  protected readonly canSubmit = computed(() => {
    if (
      this.submitting() ||
      !this.selectableAccounts().some((account) => account.id === this.destinationAccountId()) ||
      !this.title().trim()
    ) {
      return false;
    }
    if (!this.isOpenAmount() && this.amountMinor() <= 0) {
      return false;
    }
    if (!this.unlimitedUses() && (!Number.isInteger(this.maxUses()) || this.maxUses() < 1)) {
      return false;
    }
    if (
      !Number.isInteger(this.expiresInSeconds()) ||
      this.expiresInSeconds() < 60 ||
      this.expiresInSeconds() > 31_536_000
    ) {
      return false;
    }
    return true;
  });

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreatePaymentLinkPayload = {
      destination_account_id: this.destinationAccountId(),
      title: this.title().trim(),
      expires_in_seconds: this.expiresInSeconds(),
    };

    if (!this.isOpenAmount()) {
      payload.amount_minor = this.amountMinor();
    }
    if (!this.unlimitedUses()) {
      payload.max_uses = this.maxUses();
    }

    this.submitted.emit(payload);
    this.title.set('');
    this.amountMinor.set(0);
  }
}
