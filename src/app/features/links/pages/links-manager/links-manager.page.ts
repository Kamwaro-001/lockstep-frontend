import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideLink2, lucideShieldCheck } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { LedgerApiService } from '@features/ledger/data-access/ledger-api.service';
import {
  CreateLinkCardComponent,
  CreatePaymentLinkPayload,
} from '../../components/create-link-card/create-link-card.component';
import { PaymentLinksListComponent } from '../../components/payment-links-list/payment-links-list.component';
import { LinksApiService } from '../../data-access/links-api.service';

@Component({
  selector: 'app-links-manager-page',
  standalone: true,
  imports: [
    RouterLink,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    CreateLinkCardComponent,
    PaymentLinksListComponent,
  ],
  providers: [provideIcons({ lucideArrowLeft, lucideLink2, lucideShieldCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Top Shell Header -->
      <header
        class="border-b border-jungle-700/70 bg-jungle-900/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3">
          <a
            routerLink="/wallet"
            hlmBtn
            size="sm"
            variant="outline"
            class="h-8 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-100 text-xs gap-1.5"
          >
            <ng-icon name="lucideArrowLeft" class="text-xs" />
            Ledger
          </a>

          <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
          <span class="font-semibold tracking-wide text-sm">LOCKSTEP PAYMENT LINKS</span>
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 text-mint-300 text-xs"
          >
            Slice 3 · Base62 Short Checkout
          </span>
        </div>

        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300 gap-1.5"
        >
          <ng-icon name="lucideShieldCheck" class="text-canopy-400" />
          {{ cryptoService.fingerprint() }}
        </span>
      </header>

      <!-- Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        @if (bannerError()) {
          <div
            class="rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-2.5 text-xs text-red-300 flex items-center justify-between"
          >
            <span>{{ bannerError() }}</span>
            <button type="button" (click)="bannerError.set(null)" class="underline ml-4">
              Dismiss
            </button>
          </div>
        }

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-5">
            <app-create-link-card
              [accounts]="accounts()"
              [submitting]="creating()"
              (submitted)="onCreateLink($event)"
            />
          </div>

          <div class="lg:col-span-7">
            <app-payment-links-list
              [links]="linksApi.mintedLinks()"
              [revokingId]="revokingId()"
              (revokeRequested)="onRevokeLink($event)"
            />
          </div>
        </div>
      </main>
    </div>
  `,
})
export class LinksManagerPage implements OnInit {
  private readonly ledgerApi = inject(LedgerApiService);
  protected readonly linksApi = inject(LinksApiService);
  protected readonly cryptoService = inject(DeviceCryptoService);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly creating = signal(false);
  readonly revokingId = signal<string | null>(null);
  readonly bannerError = signal<string | null>(null);

  ngOnInit(): void {
    this.ledgerApi.getAccounts().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.accounts ?? []);
        this.accounts.set(list);
      },
      error: (err) => {
        this.bannerError.set(err?.error?.detail ?? 'Failed to load destination accounts.');
      },
    });
  }

  onCreateLink(payload: CreatePaymentLinkPayload): void {
    this.creating.set(true);
    this.bannerError.set(null);

    this.linksApi.createLink(payload, crypto.randomUUID()).subscribe({
      next: () => {
        this.creating.set(false);
      },
      error: (err) => {
        this.creating.set(false);
        this.bannerError.set(err?.error?.detail ?? 'Failed to create payment link.');
      },
    });
  }

  onRevokeLink(linkId: string): void {
    this.revokingId.set(linkId);
    this.bannerError.set(null);

    this.linksApi.revokeLink(linkId).subscribe({
      next: () => {
        this.revokingId.set(null);
      },
      error: (err) => {
        this.revokingId.set(null);
        this.bannerError.set(err?.error?.detail ?? 'Could not revoke payment link.');
      },
    });
  }
}
