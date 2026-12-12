import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  imports: [MinorCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-1.5">
      <div class="flex items-center justify-between text-[11px] font-mono">
        <span class="text-mist-400">
          {{ currentMinor() | minorCurrency: currency() }} /
          {{ totalMinor() | minorCurrency: currency() }}
        </span>
        <span class="font-semibold text-mint-300">{{ percent() }}%</span>
      </div>

      <div
        class="h-2 w-full overflow-hidden rounded-full bg-jungle-950 border border-jungle-700/80"
      >
        <div
          class="h-full rounded-full transition-all duration-300"
          [class]="barColorClass()"
          [style.width.%]="percent()"
        ></div>
      </div>
    </div>
  `,
})
export class ProgressBarComponent {
  readonly currentMinor = input.required<number>();
  readonly totalMinor = input.required<number>();
  readonly currency = input<'KES' | 'USD'>('KES');
  readonly tone = input<'emerald' | 'amber'>('emerald');

  protected readonly percent = computed(() => {
    const total = this.totalMinor();
    if (total <= 0) return 0;
    return Math.min(100, Math.round((this.currentMinor() / total) * 100));
  });

  protected readonly barColorClass = computed(() =>
    this.tone() === 'amber' ? 'bg-amber-400' : 'bg-canopy-400',
  );
}
