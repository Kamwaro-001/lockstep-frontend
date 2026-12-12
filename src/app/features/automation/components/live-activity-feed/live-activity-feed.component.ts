import { DatePipe, JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRadio, lucideTrash2 } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LiveStreamService } from '@core/realtime/live-stream.service';

@Component({
  selector: 'app-live-activity-feed',
  standalone: true,
  imports: [DatePipe, JsonPipe, NgIcon, HlmCardImports, HlmButtonImports, HlmBadgeImports],
  providers: [provideIcons({ lucideRadio, lucideTrash2 })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <ng-icon
            name="lucideRadio"
            [class]="
              stream.connectionState() === 'CONNECTED'
                ? 'text-canopy-400 animate-pulse text-base'
                : 'text-amber-400 text-base'
            "
          />
          <h3 class="text-xs font-semibold uppercase tracking-wider text-mist-100">
            Live Outbox & Alert Stream (SSE)
          </h3>
          <span
            hlmBadge
            variant="outline"
            [class]="
              stream.connectionState() === 'CONNECTED'
                ? 'border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[10px]'
                : 'border-[#664D22] bg-[#3D2E14] text-[#FBBF24] font-mono text-[10px]'
            "
          >
            {{ stream.connectionState() }}
          </span>
        </div>

        @if (stream.events().length > 0) {
          <button
            hlmBtn
            type="button"
            size="sm"
            variant="outline"
            (click)="stream.clearEvents()"
            class="h-7 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-300 text-[11px] gap-1 px-2"
          >
            <ng-icon name="lucideTrash2" class="text-xs" />
            Clear
          </button>
        }
      </div>

      @if (stream.events().length > 0) {
        <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
          @for (ev of stream.events(); track ev.id) {
            <div
              class="rounded-lg border border-jungle-700/80 bg-jungle-850/80 px-3 py-2 font-mono text-[11px] flex flex-wrap items-center justify-between gap-2"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span
                  hlmBadge
                  variant="outline"
                  [class]="
                    ev.event === 'budget.exceeded'
                      ? 'border-[#6E332F] bg-[#3D1F1D] text-[#F87171] text-[10px]'
                      : 'border-jungle-600 bg-jungle-900 text-mint-300 text-[10px]'
                  "
                >
                  {{ ev.event }}
                </span>
                <span class="text-mist-300 truncate">{{ ev.data | json }}</span>
              </div>

              <span class="text-[10px] text-mist-500 shrink-0">
                {{ ev.receivedAt | date: 'HH:mm:ss' : 'UTC' }} UTC
              </span>
            </div>
          }
        </div>
      } @else {
        <p class="font-mono text-[11px] text-mist-500">
          Listening on GET /v1/stream — transfers, link settlements, IOU payoffs, and budget alerts
          appear here live.
        </p>
      }
    </section>
  `,
})
export class LiveActivityFeedComponent {
  protected readonly stream = inject(LiveStreamService);
}
