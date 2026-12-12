import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideActivity, lucideX } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import {
  WebhookDeliveryRecord,
  WebhookEndpointRecord,
} from '../../data-access/automation-api.service';

@Component({
  selector: 'app-webhook-deliveries-modal',
  standalone: true,
  imports: [
    DatePipe,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    LockstepLoaderComponent,
  ],
  providers: [provideIcons({ lucideActivity, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open() && webhook(); as hook) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-jungle-950/80 backdrop-blur-xs p-4"
      >
        <section hlmCard class="w-full max-w-2xl bg-jungle-900 border-jungle-700 p-6 space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <ng-icon name="lucideActivity" class="text-canopy-400 text-lg" />
                <h2 class="text-base font-bold text-mist-100">Recent Webhook Deliveries</h2>
              </div>
              <p class="font-mono text-xs text-mint-300 truncate mt-0.5">{{ hook.target_url }}</p>
            </div>

            <button
              type="button"
              (click)="open.set(false)"
              class="text-mist-400 hover:text-mist-100 p-1 rounded"
              aria-label="Close deliveries modal"
            >
              <ng-icon name="lucideX" />
            </button>
          </div>

          @if (loading()) {
            <div class="flex justify-center py-10">
              <app-lockstep-loader label="Loading delivery attempts..." />
            </div>
          } @else {
            <div class="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              @for (d of deliveries(); track d.id) {
                <div
                  class="rounded-lg border border-jungle-700 bg-jungle-850/80 p-3 space-y-1.5 font-mono text-xs"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span
                        hlmBadge
                        variant="outline"
                        [class]="
                          d.response_status && d.response_status >= 200 && d.response_status < 300
                            ? 'border-[#244D3D] bg-[#133A2B] text-[#34D399] text-[10px]'
                            : 'border-[#6E332F] bg-[#3D1F1D] text-[#F87171] text-[10px]'
                        "
                      >
                        HTTP {{ d.response_status ?? 'ERR' }}
                      </span>
                      <span class="text-mint-300 font-semibold">{{ d.event_type }}</span>
                    </div>

                    <span class="text-[11px] text-mist-400">
                      {{ d.delivered_at || d.created_at | date: 'yyyy-MM-dd HH:mm:ss' : 'UTC' }} UTC
                    </span>
                  </div>

                  @if (d.response_body) {
                    <pre
                      class="rounded bg-jungle-950/90 border border-jungle-800 p-2 text-[11px] text-mist-300 overflow-x-auto whitespace-pre-wrap"
                      >{{ d.response_body }}</pre>
                  }
                </div>
              } @empty {
                <div class="rounded-xl border border-dashed border-jungle-700 py-10 text-center">
                  <p class="text-xs text-mist-400">No delivery attempts recorded yet.</p>
                </div>
              }
            </div>
          }

          <div class="flex justify-end">
            <button
              hlmBtn
              type="button"
              variant="outline"
              (click)="open.set(false)"
              class="border-jungle-700 bg-jungle-850 text-mist-100 text-xs"
            >
              Close
            </button>
          </div>
        </section>
      </div>
    }
  `,
})
export class WebhookDeliveriesModalComponent {
  readonly open = model<boolean>(false);
  readonly webhook = input<WebhookEndpointRecord | null>(null);
  readonly deliveries = input<WebhookDeliveryRecord[]>([]);
  readonly loading = input<boolean>(false);
}
