import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';

@Component({
  selector: 'app-net-worth-card',
  standalone: true,
  imports: [HlmCardImports, HlmBadgeImports, MinorCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      hlmCard
      class="bg-jungle-900 border-jungle-700 p-5 flex items-center justify-between gap-4"
    >
      <div class="space-y-1.5">
        <div class="flex items-center gap-2.5">
          <h2 class="text-sm font-medium text-mist-100">Net Worth / Total Balance</h2>
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
          >
            {{ currency() }}
          </span>
        </div>

        <p data-money class="font-mono text-3xl font-bold tracking-tight text-mist-100">
          {{ totalMinor() | minorCurrency: currency() }}
        </p>

        @if (secondarySubtitle()) {
          <p class="font-mono text-xs text-mist-400">{{ secondarySubtitle() }}</p>
        }

        <p class="font-mono text-[11px] text-mist-600 pt-0.5">
          {{ totalMinor().toLocaleString('en-US') }} minor units
        </p>
      </div>

      <!-- Emerald Trend Sparkline -->
      <div class="hidden sm:block w-36 h-16 shrink-0">
        <svg viewBox="0 0 140 56" class="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="jungleSparkFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#10B981" stop-opacity="0.28" />
              <stop offset="100%" stop-color="#10B981" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path [attr.d]="areaPath()" fill="url(#jungleSparkFill)" />
          <path
            [attr.d]="linePath()"
            fill="none"
            stroke="#10B981"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </section>
  `,
})
export class NetWorthCardComponent {
  readonly totalMinor = input.required<number>();
  readonly currency = input<'KES' | 'USD'>('KES');
  readonly secondarySubtitle = input<string | null>(null);
  readonly trendPoints = input<number[]>([42, 40, 48, 45, 53, 50, 62]);

  protected readonly linePath = computed(() => {
    const pts = this.trendPoints();
    if (pts.length < 2) return '';
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    const stepX = 140 / (pts.length - 1);

    return pts
      .map((val, idx) => {
        const x = +(idx * stepX).toFixed(1);
        const y = +(50 - ((val - min) / span) * 42).toFixed(1);
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  });

  protected readonly areaPath = computed(() => {
    const line = this.linePath();
    return line ? `${line} L 140 56 L 0 56 Z` : '';
  });
}
