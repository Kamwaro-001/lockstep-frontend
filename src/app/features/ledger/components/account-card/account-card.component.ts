import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';
import {
  StatusBadgeComponent,
  WalletStatus,
} from '@shared/components/status-badge/status-badge.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';

export type AccountType = 'MAIN' | 'VAULT' | 'EXTERNAL';

export interface WalletAccount {
  id: string;
  name: string;
  type: AccountType;
  balance_minor: number;
  currency: 'KES' | 'USD';
  status?: WalletStatus;
  target_minor?: number | null;
}

@Component({
  selector: 'app-account-card',
  standalone: true,
  imports: [HlmCardImports, StatusBadgeComponent, MinorCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="selected.emit(account())" [class]="cardClasses()">
      <div class="flex items-start justify-between gap-2 w-full">
        <div class="text-left min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-mist-400 truncate">
            {{ typeLabel() }}: {{ account().name }}
          </p>
          <p class="font-mono text-[11px] text-mist-600 truncate mt-0.5">
            Account: {{ account().id }}
          </p>
        </div>

        @if (selectedState()) {
          <span
            class="h-2 w-2 rounded-full bg-canopy-400 shrink-0 mt-1"
            title="Active ledger filter"
          ></span>
        }
      </div>

      <p data-money class="font-mono text-lg font-bold text-mist-100 mt-3 text-left">
        {{ account().balance_minor | minorCurrency: account().currency }}
      </p>

      <div class="mt-3 flex items-center justify-between gap-2 w-full">
        @if (account().status) {
          <app-status-badge [status]="account().status!" />
        } @else {
          <app-status-badge status="ACTIVE" />
        }

        @if (account().target_minor) {
          <span class="font-mono text-[11px] text-mist-400">
            TARGET {{ account().target_minor! | minorCurrency: account().currency }}
          </span>
        }
      </div>
    </button>
  `,
})
export class AccountCardComponent {
  readonly account = input.required<WalletAccount>();
  readonly selectedState = input<boolean>(false);

  readonly selected = output<WalletAccount>();

  protected readonly typeLabel = computed(() => {
    switch (this.account().type) {
      case 'MAIN':
        return 'MAIN WALLET';
      case 'VAULT':
        return 'SAVINGS VAULT';
      case 'EXTERNAL':
        return 'EXTERNAL';
    }
  });

  protected readonly cardClasses = computed(() => {
    const base =
      'w-full rounded-xl border p-4 transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-400';
    return this.selectedState()
      ? `${base} bg-jungle-850 border-canopy-400/80`
      : `${base} bg-jungle-850/60 border-jungle-700 hover:border-jungle-600 hover:bg-jungle-850`;
  });
}
