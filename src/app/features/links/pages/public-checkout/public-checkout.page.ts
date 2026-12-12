import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideCheckCircle2,
  lucideLink2,
  lucideLock,
  lucideShieldCheck,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { AuthStore } from '@core/auth/auth.store';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { LedgerApiService } from '@features/ledger/data-access/ledger-api.service';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import {
  StatusBadgeComponent,
  WalletStatus,
} from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import {
  LinksApiService,
  PayLinkPayload,
  PayLinkResponse,
} from '../../data-access/links-api.service';

@Component({
  selector: 'app-public-checkout-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmFieldImports,
    HlmBadgeImports,
    MoneyInputComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
  ],
  providers: [
    provideIcons({
      lucideLink2,
      lucideLock,
      lucideShieldCheck,
      lucideCheckCircle2,
      lucideArrowLeft,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Top Bar -->
      <header
        class="border-b border-jungle-700/70 bg-jungle-900/60 px-6 py-3.5 flex items-center justify-between"
      >
        <div class="flex items-center gap-3">
          <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
          <span class="font-semibold tracking-wide text-sm">LOCKSTEP CHECKOUT</span>
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 font-mono text-xs text-mint-300"
          >
            /p/{{ code() }}
          </span>
        </div>

        @if (authStore.isAuthenticated()) {
          <a
            routerLink="/wallet"
            hlmBtn
            size="sm"
            variant="outline"
            class="h-8 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-100 text-xs gap-1.5"
          >
            <ng-icon name="lucideArrowLeft" class="text-xs" />
            Wallet
          </a>
        }
      </header>

      <!-- Centered Checkout Card -->
      <main class="flex-1 flex items-center justify-center p-6">
        <div class="w-full max-w-md space-y-5">
          @if (receipt(); as tx) {
            <!-- Settled Receipt -->
            <section hlmCard class="bg-jungle-900 border-jungle-700 p-6 space-y-5">
              <div class="flex items-center gap-3">
                <div
                  class="h-11 w-11 rounded-xl bg-[#133A2B] border border-[#244D3D] flex items-center justify-center text-[#34D399]"
                >
                  <ng-icon name="lucideCheckCircle2" class="text-2xl" />
                </div>
                <div>
                  <h1 class="text-lg font-bold text-mist-100">Payment Settled</h1>
                  <p class="text-xs text-mist-400">Double-entry ledger transfer committed</p>
                </div>
              </div>

              <div
                class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-4 space-y-2.5 font-mono text-xs"
              >
                <div class="flex items-center justify-between">
                  <span class="text-mist-400">Settled Amount</span>
                  <span data-money class="text-base font-bold text-canopy-400">
                    {{ tx.settled_amount_minor | minorCurrency: tx.currency }}
                  </span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-mist-400">Transaction ID</span>
                  <span class="text-mint-300 truncate max-w-[210px]">{{ tx.transaction_id }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-mist-400">Link Status</span>
                  <app-status-badge [status]="tx.link_status" />
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-mist-400">Remaining Uses</span>
                  <span class="text-mist-100">{{ tx.remaining_uses ?? 'Unlimited' }}</span>
                </div>
              </div>

              <a
                routerLink="/wallet"
                hlmBtn
                class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
              >
                Return to Ledger Dashboard
              </a>
            </section>
          } @else {
            <!-- Checkout Form -->
            <section hlmCard class="bg-jungle-900 border-jungle-700 p-6 space-y-5">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                    Payment Request
                  </p>
                  <h1 class="text-xl font-bold text-mist-100 mt-0.5">{{ linkTitle() }}</h1>
                  <p class="font-mono text-xs text-mint-300 mt-0.5">Code: {{ code() }}</p>
                </div>

                <app-status-badge [status]="linkStatus()" />
              </div>

              @if (errorMessage()) {
                <p
                  class="text-xs text-red-400 bg-red-950/40 border border-red-800/60 rounded-md px-3 py-2"
                  role="alert"
                >
                  {{ errorMessage() }}
                </p>
              }

              @if (!authStore.isAuthenticated()) {
                <!-- Unauthenticated Prompt -->
                <div class="rounded-lg border border-jungle-700 bg-jungle-850/80 p-4 space-y-3">
                  <div class="flex items-center gap-2 text-xs font-semibold text-mist-100">
                    <ng-icon name="lucideLock" class="text-canopy-400" />
                    <span>Sign in to authorize payment</span>
                  </div>
                  <p class="text-xs text-mist-400">
                    Lockstep requires a device-bound session and your transaction PIN to settle
                    payment links.
                  </p>
                  <button
                    hlmBtn
                    type="button"
                    (click)="goToLogin()"
                    class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
                  >
                    Sign In to Pay
                  </button>
                </div>
              } @else {
                <!-- Authenticated Payer Form -->
                <form (ngSubmit)="onPay()" class="space-y-4">
                  <!-- Fixed vs Open Amount Display -->
                  @if (fixedAmountMinor() !== null) {
                    <div
                      class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-3.5 flex items-center justify-between"
                    >
                      <span class="text-xs text-mist-400">Amount Due</span>
                      <span data-money class="font-mono text-xl font-bold text-mist-100">
                        {{ fixedAmountMinor()! | minorCurrency: currency() }}
                      </span>
                    </div>
                  } @else {
                    <div hlmField>
                      <label hlmLabel for="open-pay-amount" class="text-xs text-mist-100">
                        Enter Amount ({{ currency() }})
                      </label>
                      <app-money-input
                        inputId="open-pay-amount"
                        [currency]="currency()"
                        [(minorUnits)]="customAmountMinor"
                      />
                    </div>
                  }

                  <!-- Source Account -->
                  <div hlmField>
                    <label hlmLabel for="payer-account" class="text-xs text-mist-100"
                      >Pay From Account</label
                    >
                    <select
                      id="payer-account"
                      name="payerAccount"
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

                  <!-- Transaction PIN -->
                  <div hlmField>
                    <label hlmLabel for="checkout-pin" class="text-xs text-mist-100">
                      4–6 Digit Transaction PIN
                    </label>
                    <input
                      hlmInput
                      id="checkout-pin"
                      name="checkoutPin"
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
                    class="flex items-center justify-between rounded-md border border-jungle-700/80 bg-jungle-850/70 px-3 py-2 font-mono text-[11px] text-mist-400"
                  >
                    <span class="flex items-center gap-1.5">
                      <ng-icon name="lucideShieldCheck" class="text-canopy-400" />
                      {{ cryptoService.fingerprint() }}
                    </span>
                    <span>idmp_{{ idempotencyKey().slice(0, 8) }}</span>
                  </div>

                  <button
                    hlmBtn
                    type="submit"
                    [disabled]="!canPay()"
                    class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
                  >
                    {{ paying() ? 'Settling Payment...' : 'Authorize & Pay Link' }}
                  </button>
                </form>
              }
            </section>
          }
        </div>
      </main>
    </div>
  `,
})
export class PublicCheckoutPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ledgerApi = inject(LedgerApiService);
  private readonly linksApi = inject(LinksApiService);
  protected readonly authStore = inject(AuthStore);
  protected readonly cryptoService = inject(DeviceCryptoService);

  readonly code = signal('');
  readonly linkTitle = signal('Payment Link');
  readonly currency = signal<'KES' | 'USD'>('KES');
  readonly linkStatus = signal<WalletStatus>('ACTIVE');
  readonly fixedAmountMinor = signal<number | null>(null);
  readonly customAmountMinor = signal<number>(0);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly sourceAccountId = signal('');
  readonly pin = signal('');
  readonly idempotencyKey = signal(crypto.randomUUID());
  readonly paying = signal(false);
  readonly linkInfoLoaded = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly receipt = signal<PayLinkResponse | null>(null);

  readonly matchingAccounts = computed(() => {
    const curr = this.currency();
    const list = this.accounts().filter((a) => a.type !== 'EXTERNAL' && a.currency === curr);
    return list.length > 0 ? list : this.accounts().filter((a) => a.type !== 'EXTERNAL');
  });

  readonly payableAmountMinor = computed(() =>
    this.fixedAmountMinor() !== null ? this.fixedAmountMinor()! : this.customAmountMinor(),
  );

  readonly canPay = computed(
    () =>
      !this.paying() &&
      this.linkInfoLoaded() &&
      !!this.sourceAccountId() &&
      this.payableAmountMinor() > 0 &&
      /^[0-9]{4,6}$/.test(this.pin()),
  );

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('code') ?? '';
    this.code.set(slug);

    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('title')) this.linkTitle.set(qp.get('title')!);
    if (qp.get('currency') === 'USD' || qp.get('currency') === 'KES') {
      this.currency.set(qp.get('currency') as 'KES' | 'USD');
    }
    const rawAmount = qp.get('amount_minor');
    if (rawAmount && +rawAmount > 0) {
      this.fixedAmountMinor.set(+rawAmount);
    }

    this.linksApi.getPublicLinkInfo(slug).subscribe({
      next: (info) => {
        if (info.title) this.linkTitle.set(info.title);
        this.currency.set(info.currency);
        this.fixedAmountMinor.set(info.amount_minor ?? null);
        if (info.status) this.linkStatus.set(info.status);
        this.linkInfoLoaded.set(true);
        this.selectPreferredAccount();
      },
      error: (err) => {
        this.errorMessage.set(
          this.apiErrorMessage(err) ??
            (err?.status === 410
              ? 'This payment link is expired, exhausted, or revoked.'
              : 'Could not load payment link details.'),
        );
      },
    });

    if (this.authStore.isAuthenticated()) {
      this.ledgerApi.getAccounts().subscribe({
        next: (res) => {
          const list = Array.isArray(res) ? res : (res.accounts ?? []);
          this.accounts.set(list);
          this.selectPreferredAccount();
        },
        error: () => {
          this.errorMessage.set('Could not load your payer accounts.');
        },
      });
    }
  }

  protected onPinChange(raw: string): void {
    this.pin.set(raw.replace(/\D/g, '').slice(0, 6));
  }

  protected goToLogin(): void {
    void this.router.navigate(['/auth/login'], {
      queryParams: { returnUrl: this.router.url },
    });
  }

  protected onPay(): void {
    if (!this.canPay()) return;
    this.paying.set(true);
    this.errorMessage.set(null);

    const payload: PayLinkPayload = {
      source_account_id: this.sourceAccountId(),
      pin: this.pin(),
    };
    if (this.fixedAmountMinor() === null) {
      payload.amount_minor = this.customAmountMinor();
    }

    this.linksApi.payLink(this.code(), payload, this.idempotencyKey()).subscribe({
      next: (res) => {
        this.paying.set(false);
        this.pin.set('');
        this.receipt.set(res);
      },
      error: (err) => {
        this.paying.set(false);
        this.pin.set('');
        const apiMessage = this.apiErrorMessage(err);
        this.errorMessage.set(
          err?.status === 410
            ? 'This payment link is expired, exhausted, or revoked.'
            : err?.status >= 500
              ? `${apiMessage ?? 'Payment service error.'} Check your transaction history before retrying, especially if your balance changed.`
              : (apiMessage ?? 'Payment failed. Check your account details and try again.'),
        );
      },
    });
  }

  private selectPreferredAccount(): void {
    const list = this.accounts();
    const preferred =
      list.find((a) => a.type === 'MAIN' && a.currency === this.currency()) ??
      list.find((a) => a.currency === this.currency()) ??
      list[0];
    if (preferred) this.sourceAccountId.set(preferred.id);
  }

  private apiErrorMessage(err: unknown): string | null {
    if (!(err instanceof HttpErrorResponse) || !this.isRecord(err.error)) return null;

    const body = err.error;
    if (this.isRecord(body['error']) && typeof body['error']['message'] === 'string') {
      return body['error']['message'];
    }
    if (typeof body['message'] === 'string') return body['message'];
    return typeof body['detail'] === 'string' ? body['detail'] : null;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
