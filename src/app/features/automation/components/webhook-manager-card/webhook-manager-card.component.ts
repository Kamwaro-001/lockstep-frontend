import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideActivity,
  lucideKeyRound,
  lucidePlus,
  lucideTrash2,
  lucideWebhook,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { CopyUrlBoxComponent } from '@shared/components/copy-url-box/copy-url-box.component';
import {
  CreateWebhookPayload,
  WebhookEndpointRecord,
  WebhookEventType,
} from '../../data-access/automation-api.service';

const AVAILABLE_EVENTS: WebhookEventType[] = [
  '*',
  'transfer.settled',
  'transfer.reversed',
  'link.paid',
  'budget.exceeded',
  'iou.settled',
  'transfer.posted',
  'income.posted',
  'expense.posted',
];

@Component({
  selector: 'app-webhook-manager-card',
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
    CopyUrlBoxComponent,
  ],
  providers: [
    provideIcons({ lucideWebhook, lucidePlus, lucideTrash2, lucideActivity, lucideKeyRound }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideWebhook" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Developer Webhooks</h2>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
        >
          HMAC-SHA256
        </span>
      </div>

      <!-- One-Time Signing Secret Banner -->
      @if (latestSecret(); as secret) {
        <div class="rounded-lg border border-[#244D3D] bg-[#133A2B]/60 p-3.5 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-[#34D399]">
            <span class="flex items-center gap-1.5">
              <ng-icon name="lucideKeyRound" />
              Copy Signing Secret Now (Shown Once)
            </span>
            <button
              type="button"
              (click)="dismissSecret.emit()"
              class="text-[11px] underline text-mist-200 hover:text-mist-100"
            >
              Done
            </button>
          </div>
          <app-copy-url-box [url]="secret" />
        </div>
      }

      <!-- Create Webhook Form -->
      <form (ngSubmit)="onSubmit()" class="space-y-3.5">
        <div hlmField>
          <label hlmLabel for="webhook-url" class="text-xs text-mist-100"
            >Target Endpoint URL</label
          >
          <input
            hlmInput
            id="webhook-url"
            name="webhookUrl"
            type="url"
            required
            placeholder="https://example.com/hooks/lockstep"
            [ngModel]="targetUrl()"
            (ngModelChange)="targetUrl.set($event)"
            class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <div hlmField>
          <label hlmLabel class="text-xs text-mist-100">Subscribed Events</label>
          <div class="flex flex-wrap gap-1.5 pt-1">
            @for (ev of allEvents; track ev) {
              <button
                type="button"
                (click)="toggleEvent(ev)"
                [class]="
                  selectedEvents().includes(ev)
                    ? 'rounded-md border border-canopy-400 bg-canopy-500/20 px-2 py-1 font-mono text-[11px] font-semibold text-mint-300'
                    : 'rounded-md border border-jungle-700 bg-jungle-850 px-2 py-1 font-mono text-[11px] text-mist-400 hover:text-mist-100'
                "
              >
                {{ ev }}
              </button>
            }
          </div>
        </div>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-9 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-xs font-semibold gap-1.5"
        >
          <ng-icon name="lucidePlus" class="text-xs" />
          {{ creating() ? 'Registering Endpoint...' : 'Register Webhook Endpoint' }}
        </button>
      </form>

      <!-- Registered Endpoints List -->
      <div class="pt-3 border-t border-jungle-700/70 space-y-2.5">
        @for (hook of webhooks(); track hook.id) {
          <div class="rounded-lg border border-jungle-700 bg-jungle-850/75 p-3 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <p class="font-mono text-xs text-mist-100 break-all">{{ hook.target_url }}</p>

              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  hlmBtn
                  type="button"
                  size="sm"
                  variant="outline"
                  (click)="inspectDeliveries.emit(hook)"
                  class="h-7 border-jungle-700 bg-jungle-900 hover:bg-jungle-800 text-mint-300 text-[11px] gap-1 px-2"
                >
                  <ng-icon name="lucideActivity" class="text-xs" />
                  Deliveries
                </button>

                <button
                  hlmBtn
                  type="button"
                  size="sm"
                  variant="outline"
                  [disabled]="deletingId() === hook.id"
                  (click)="deleteRequested.emit(hook.id)"
                  class="h-7 border-jungle-700 bg-jungle-900 hover:bg-[#3D1F1D] hover:text-[#F87171] hover:border-[#6E332F] text-mist-300 px-2"
                  aria-label="Delete webhook"
                >
                  <ng-icon name="lucideTrash2" class="text-xs" />
                </button>
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              @for (ev of hook.events; track ev) {
                <span
                  hlmBadge
                  variant="outline"
                  class="border-jungle-700 bg-jungle-900 font-mono text-[10px] text-mint-300"
                >
                  {{ ev }}
                </span>
              }
            </div>
          </div>
        } @empty {
          <p class="text-[11px] text-mist-500 text-center py-3">
            No webhook endpoints registered yet.
          </p>
        }
      </div>
    </section>
  `,
})
export class WebhookManagerCardComponent {
  readonly webhooks = input.required<WebhookEndpointRecord[]>();
  readonly latestSecret = input<string | null>(null);
  readonly creating = input<boolean>(false);
  readonly deletingId = input<string | null>(null);

  readonly created = output<CreateWebhookPayload>();
  readonly deleteRequested = output<string>();
  readonly inspectDeliveries = output<WebhookEndpointRecord>();
  readonly dismissSecret = output<void>();

  protected readonly allEvents = AVAILABLE_EVENTS;
  protected readonly targetUrl = signal('');
  protected readonly selectedEvents = signal<WebhookEventType[]>([
    'transfer.settled',
    'budget.exceeded',
  ]);

  protected readonly canSubmit = computed(() => {
    const url = this.targetUrl().trim();
    if (this.creating() || this.selectedEvents().length === 0) return false;
    return /^https?:\/\/.+/.test(url);
  });

  protected toggleEvent(ev: WebhookEventType): void {
    this.selectedEvents.update((list) =>
      list.includes(ev) ? list.filter((item) => item !== ev) : [...list, ev],
    );
  }

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    this.created.emit({
      target_url: this.targetUrl().trim(),
      events: this.selectedEvents(),
    });
    this.targetUrl.set('');
  }
}
