import { ChangeDetectionStrategy, Component, effect, input, model, signal } from '@angular/core';
import { HlmInputImports } from '@spartan-ng/helm/input';

@Component({
  selector: 'app-money-input',
  standalone: true,
  imports: [HlmInputImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative flex items-center">
      <span
        class="pointer-events-none absolute left-3 font-mono text-xs font-semibold text-mist-400"
      >
        {{ currency() }}
      </span>
      <input
        hlmInput
        type="text"
        inputmode="decimal"
        [id]="inputId()"
        [disabled]="disabled()"
        [value]="rawValue()"
        (input)="onRawInput($event)"
        (blur)="onBlur()"
        placeholder="0.00"
        class="bg-jungle-850 border-jungle-700 pl-12 pr-36 font-mono text-mist-100 placeholder:text-mist-600"
      />
      <span
        class="pointer-events-none absolute right-2.5 rounded bg-jungle-950/90 border border-jungle-700 px-2 py-0.5 font-mono text-[11px] text-mist-400"
      >
        {{ minorUnits().toLocaleString('en-US') }} minor units
      </span>
    </div>
  `,
})
export class MoneyInputComponent {
  readonly currency = input<'KES' | 'USD'>('KES');
  readonly inputId = input<string>('amount');
  readonly disabled = input<boolean>(false);

  /** Two-way bound integer minor units (e.g., 4500000 = 45,000.00) */
  readonly minorUnits = model<number>(0);
  protected readonly rawValue = signal('');
  private lastEmittedMinor = this.minorUnits();

  constructor() {
    effect(() => {
      const minor = this.minorUnits();
      if (minor !== this.lastEmittedMinor) {
        this.rawValue.set(this.formatMinorUnits(minor));
        this.lastEmittedMinor = minor;
      }
    });
  }

  protected onRawInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    this.rawValue.set(el.value);

    // Strip non-numeric characters except a single decimal point
    const cleaned = el.value.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;

    const [majorStr = '0', minorStr = ''] = normalized.split('.');
    const major = Number.parseInt(majorStr || '0', 10) || 0;
    const minor = Number.parseInt(minorStr.padEnd(2, '0').slice(0, 2), 10) || 0;

    const amount = major * 100 + minor;
    this.lastEmittedMinor = amount;
    this.minorUnits.set(amount);
  }

  protected onBlur(): void {
    const minor = this.minorUnits();
    this.rawValue.set(this.formatMinorUnits(minor));
    this.lastEmittedMinor = minor;
  }

  private formatMinorUnits(minor: number): string {
    if (!minor) return '';
    const major = Math.floor(minor / 100);
    const cents = (minor % 100).toString().padStart(2, '0');
    return `${major}.${cents}`;
  }
}
