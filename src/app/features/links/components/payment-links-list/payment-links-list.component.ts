import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideExternalLink, lucideLink2 } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { CopyUrlBoxComponent } from '@shared/components/copy-url-box/copy-url-box.component';
import {
  StatusBadgeComponent,
  WalletStatus,
} from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';

export interface PaymentLinkRecord {
  link_id: string;
  code: string;
  short_url: string;
  status: WalletStatus;
  expires_at: string;
  currency: 'KES' | 'USD';
  amount_minor?: number | null;
  title?: string;
  max_uses?: number | null;
}

@Component({
  selector: 'app-payment-links-list',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    CopyUrlBoxComponent,
    StatusBadgeComponent,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideLink2, lucideExternalLink, lucideBan })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold text-mist-100">Minted Payment Links</h2>
          <p class="text-xs text-mist-400">
            Share short URLs or revoke active links via <code class="text-mint-300">link_id</code>
          </p>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-700 bg-jungle-850 font-mono text-xs text-mist-400"
        >
          {{ links().length }} {{ links().length === 1 ? 'link' : 'links' }}
        </span>
      </div>

      <div class="space-y-3">
        @for (link of links(); track link.link_id) {
          <div class="rounded-xl border border-jungle-700 bg-jungle-850/75 p-4 space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="space-y-0.5 min-w-0">
                <div class="flex items-center gap-2">
                  <p class="font-semibold text-sm text-mist-100 truncate">
                    {{ link.title || 'Payment Link' }}
                  </p>
                  <span class="font-mono text-xs text-mint-300">#{{ link.code }}</span>
                </div>
                <p class="font-mono text-[11px] text-mist-600 truncate">ID: {{ link.link_id }}</p>
              </div>

              <div class="flex items-center gap-2">
                <span data-money class="font-mono text-sm font-bold text-mist-100">
                  @if (link.amount_minor) {
                    {{ link.amount_minor | minorCurrency: link.currency }}
                  } @else {
                    OPEN ({{ link.currency }})
                  }
                </span>
                <app-status-badge [status]="link.status" />
              </div>
            </div>

            <app-copy-url-box [url]="link.short_url" />

            <div
              class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-mist-400"
            >
              <div class="font-mono space-x-3">
                <span>EXP: {{ link.expires_at | date: 'yyyy-MM-dd HH:mm' : 'UTC' }} UTC</span>
                <span>USES: {{ link.max_uses ? 'Max ' + link.max_uses : 'Unlimited' }}</span>
              </div>

              <div class="flex items-center gap-2">
                <a
                  [routerLink]="['/pay', link.code]"
                  [queryParams]="{
                    title: link.title || 'Payment Link',
                    currency: link.currency,
                    amount_minor: link.amount_minor ?? null,
                  }"
                  hlmBtn
                  size="sm"
                  variant="outline"
                  class="h-7 border-jungle-700 bg-jungle-900 hover:bg-jungle-800 text-mint-300 text-[11px] gap-1"
                >
                  <ng-icon name="lucideExternalLink" class="text-xs" />
                  Open Checkout
                </a>

                @if (link.status === 'ACTIVE') {
                  <button
                    hlmBtn
                    type="button"
                    size="sm"
                    variant="outline"
                    [disabled]="revokingId() === link.link_id"
                    (click)="revokeRequested.emit(link.link_id)"
                    class="h-7 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-100 text-[11px] gap-1"
                  >
                    <ng-icon name="lucideBan" class="text-xs" />
                    {{ revokingId() === link.link_id ? 'Revoking...' : 'Revoke' }}
                  </button>
                }
              </div>
            </div>
          </div>
        } @empty {
          <div
            class="rounded-xl border border-dashed border-jungle-700 py-10 px-4 text-center space-y-1"
          >
            <p class="text-xs font-medium text-mist-300">
              No payment links minted in this session yet
            </p>
            <p class="text-[11px] text-mist-500">
              Generate a fixed or open-amount Base62 link on the left to share or test checkout.
            </p>
          </div>
        }
      </div>
    </section>
  `,
})
export class PaymentLinksListComponent {
  readonly links = input.required<PaymentLinkRecord[]>();
  readonly revokingId = input<string | null>(null);

  readonly revokeRequested = output<string>();
}
