import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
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
    FormsModule,
    HlmButtonImports,
    HlmCardImports,
    HlmInputImports,
    CreateLinkCardComponent,
    PaymentLinksListComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-4 pb-24 space-y-6 md:p-6 md:pb-6">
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

        <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-3">
          <div>
            <h2 class="text-base font-semibold text-mist-100">Pay with a Payment Link</h2>
            <p class="text-xs text-mist-400">
              Paste a copied short link or enter its code to continue to checkout.
            </p>
          </div>
          <form (ngSubmit)="openPaymentLink()" class="flex flex-col sm:flex-row gap-2">
            <input
              hlmInput
              id="payment-link-input"
              name="paymentLink"
              type="text"
              autocomplete="url"
              placeholder="https://.../p/abc123 or abc123"
              [ngModel]="paymentLinkInput()"
              (ngModelChange)="onPaymentLinkInputChange($event)"
              class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
            />
            <button
              hlmBtn
              type="submit"
              [disabled]="!paymentLinkInput().trim()"
              class="shrink-0 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-xs"
            >
              Continue to Checkout
            </button>
          </form>
          @if (paymentLinkError()) {
            <p class="text-xs text-red-300" role="alert">{{ paymentLinkError() }}</p>
          }
        </section>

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
  private readonly router = inject(Router);
  protected readonly linksApi = inject(LinksApiService);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly paymentLinkInput = signal('');
  readonly paymentLinkError = signal<string | null>(null);
  readonly creating = signal(false);
  readonly revokingId = signal<string | null>(null);
  readonly bannerError = signal<string | null>(null);

  ngOnInit(): void {
    this.linksApi.getLinks().subscribe({
      error: (err) => {
        this.bannerError.set(err?.error?.detail ?? 'Failed to load your payment links.');
      },
    });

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

  onPaymentLinkInputChange(value: string): void {
    this.paymentLinkInput.set(value);
    this.paymentLinkError.set(null);
  }

  openPaymentLink(): void {
    const code = this.extractPaymentLinkCode(this.paymentLinkInput().trim());
    if (!code) {
      this.paymentLinkError.set('Enter a valid payment link URL or code.');
      return;
    }

    void this.router.navigate(['/pay', code]);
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

  private extractPaymentLinkCode(value: string): string | null {
    if (/^[A-Za-z0-9]+$/.test(value)) return value;

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return null;
    }

    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length !== 2 || !['p', 'pay'].includes(segments[0])) return null;
    return /^[A-Za-z0-9]+$/.test(segments[1]) ? segments[1] : null;
  }
}
