import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';

export type WalletStatus =
  | 'SETTLED'
  | 'PENDING'
  | 'REVERSED'
  | 'FAILED'
  | 'ACTIVE'
  | 'EXHAUSTED'
  | 'EXPIRED'
  | 'REVOKED'
  | 'ARCHIVED';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [HlmBadgeImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span hlmBadge variant="outline" [class]="badgeClasses()">
      <span [class]="dotClasses()"></span>
      {{ status() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<WalletStatus>();

  protected readonly badgeClasses = computed(() => {
    const base =
      'font-mono text-[11px] font-semibold tracking-wider uppercase gap-1.5 px-2.5 py-0.5';
    switch (this.status()) {
      case 'SETTLED':
      case 'ACTIVE':
        return `${base} bg-[#133A2B] text-[#34D399] border-[#244D3D]`;
      case 'PENDING':
        return `${base} bg-[#3A2E14] text-[#FBBF24] border-[#6B531D]`;
      case 'REVERSED':
      case 'FAILED':
      case 'REVOKED':
        return `${base} bg-[#3D1F1D] text-[#F87171] border-[#6E332F]`;
      default:
        return `${base} bg-jungle-850 text-mist-400 border-jungle-700`;
    }
  });

  protected readonly dotClasses = computed(() => {
    switch (this.status()) {
      case 'SETTLED':
      case 'ACTIVE':
        return 'h-1.5 w-1.5 rounded-full bg-[#34D399]';
      case 'PENDING':
        return 'h-1.5 w-1.5 rounded-full bg-[#FBBF24]';
      case 'REVERSED':
      case 'FAILED':
      case 'REVOKED':
        return 'h-1.5 w-1.5 rounded-full bg-[#F87171]';
      default:
        return 'h-1.5 w-1.5 rounded-full bg-mist-400';
    }
  });
}
