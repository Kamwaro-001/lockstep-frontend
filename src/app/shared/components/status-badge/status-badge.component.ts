import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';

export type WalletStatus =
  | 'SETTLED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'DELIVERED'
  | 'OPEN'
  | 'PARTIALLY_PAID'
  | 'PENDING'
  | 'PAUSED'
  | 'REVERSED'
  | 'REVOKED'
  | 'EXPIRED'
  | 'EXHAUSTED'
  | 'WRITTEN_OFF'
  | 'CANCELED'
  | 'CANCELLED'
  | 'FAILED';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [HlmBadgeImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span hlmBadge [class]="badgeClasses()">
      {{ displayLabel() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<WalletStatus>();

  protected readonly displayLabel = computed(() => this.status().replace(/_/g, ' '));

  protected readonly badgeClasses = computed(() => {
    const base = 'font-mono text-[11px] font-semibold tracking-wider uppercase px-2 py-0.5 border';
    switch (this.status()) {
      case 'SETTLED':
      case 'ACTIVE':
      case 'COMPLETED':
      case 'DELIVERED':
        return `${base} bg-[#133A2B] text-[#34D399] border-[#244D3D]`;
      case 'OPEN':
      case 'PARTIALLY_PAID':
      case 'PENDING':
      case 'PAUSED':
        return `${base} bg-[#3D2E14] text-[#FBBF24] border-[#664D22]`;
      case 'REVERSED':
      case 'REVOKED':
      case 'EXPIRED':
      case 'EXHAUSTED':
      case 'WRITTEN_OFF':
      case 'CANCELED':
      case 'CANCELLED':
      case 'FAILED':
        return `${base} bg-[#3D1F1D] text-[#F87171] border-[#6E332F]`;
    }
  });
}
