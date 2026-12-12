import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendarClock } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { CreateSchedulePayload } from '../../data-access/automation-api.service';

export type ScheduleDestinationMode = 'p2p' | 'internal' | 'expense';

const INTERVAL_PRESETS = [
  { label: 'Every 5 Minutes (300s)', seconds: 300 },
  { label: 'Hourly (3,600s)', seconds: 3600 },
  { label: 'Daily (86,400s)', seconds: 86400 },
  { label: 'Weekly (604,800s)', seconds: 604800 },
  { label: '30-Day Monthly (2,592,000s)', seconds: 2592000 },
];

@Component({
  selector: 'app-create-schedule-card',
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
    MoneyInputComponent,
    MinorCurrencyPipe,
  ],
  providers: [provideIcons({ lucideCalendarClock })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideCalendarClock" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Create Recurring Schedule</h2>
        </div>

        <div class="flex rounded-md border border-jungle-700 bg-jungle-850 p-0.5 text-[11px]">
          <button
            type="button"
            (click)="setMode('p2p')"
            [class]="
              mode() === 'p2p'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            P2P
          </button>
          <button
            type="button"
            (click)="setMode('internal')"
            [class]="
              mode() === 'internal'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            Internal
          </button>
          <button
            type="button"
            (click)="setMode('expense')"
            [class]="
              mode() === 'expense'
                ? 'rounded bg-jungle-800 px-2 py-1 font-medium text-mint-300'
                : 'px-2 py-1 text-mist-400 hover:text-mist-100'
            "
          >
            Expense
          </button>
        </div>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Source & Destination -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel for="sched-source" class="text-xs text-mist-100">Source Account</label>
            <select
              id="sched-source"
              name="schedSource"
              [ngModel]="sourceAccountId()"
              (ngModelChange)="sourceAccountId.set($event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              @for (acc of eligibleSources(); track acc.id) {
                <option [value]="acc.id">
                  {{ acc.name }} — {{ acc.balance_minor | minorCurrency: acc.currency }}
                </option>
              }
            </select>
          </div>

          <div hlmField>
            <label hlmLabel for="sched-dest" class="text-xs text-mist-100">
              @switch (mode()) {
                @case ('p2p') {
                  Recipient (@handle)
                }
                @case ('internal') {
                  Destination Account
                }
                @case ('expense') {
                  Expense Category Code
                }
              }
            </label>

            @if (mode() === 'internal') {
              <select
                id="sched-dest"
                name="schedDestAccount"
                [ngModel]="destinationValue()"
                (ngModelChange)="destinationValue.set($event)"
                class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
              >
                <option value="" disabled>Select target account</option>
                @for (acc of destinationAccounts(); track acc.id) {
                  <option [value]="acc.id">{{ acc.name }} ({{ acc.type }})</option>
                }
              </select>
            } @else if (mode() === 'p2p') {
              <input
                hlmInput
                id="sched-dest"
                name="schedDestHandle"
                type="text"
                placeholder="@sam"
                [ngModel]="destinationValue()"
                (ngModelChange)="destinationValue.set($event)"
                class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
              />
            } @else {
              <input
                hlmInput
                id="sched-dest"
                name="schedDestCategory"
                type="text"
                placeholder="RENT"
                [ngModel]="categoryCode()"
                (ngModelChange)="categoryCode.set($event.toUpperCase())"
                class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 placeholder:text-mist-600"
              />
            }
          </div>
        </div>

        <!-- Amount & Interval -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel for="sched-amount" class="text-xs text-mist-100">Amount</label>
            <app-money-input
              inputId="sched-amount"
              [currency]="activeCurrency()"
              [(minorUnits)]="amountMinor"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="sched-interval" class="text-xs text-mist-100">Cadence</label>
            <select
              id="sched-interval"
              name="schedInterval"
              [ngModel]="intervalSeconds()"
              (ngModelChange)="intervalSeconds.set(+$event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              @for (preset of presets; track preset.seconds) {
                <option [value]="preset.seconds">{{ preset.label }}</option>
              }
            </select>
          </div>
        </div>

        <!-- First Run Timestamp & Optional Reference -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel for="sched-next-run" class="text-xs text-mist-100"
              >First Run (Local)</label
            >
            <input
              hlmInput
              id="sched-next-run"
              name="schedNextRun"
              type="datetime-local"
              required
              [ngModel]="nextRunLocal()"
              (ngModelChange)="nextRunLocal.set($event)"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="sched-ref" class="text-xs text-mist-100"
              >Reference (Optional)</label
            >
            <input
              hlmInput
              id="sched-ref"
              name="schedRef"
              type="text"
              placeholder="Monthly rent"
              [ngModel]="reference()"
              (ngModelChange)="reference.set($event)"
              class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
            />
          </div>
        </div>

        <p class="text-[11px] text-mist-400">
          Creating this schedule authorizes background worker executions without prompting for a PIN
          on each run.
        </p>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
        >
          {{ submitting() ? 'Creating Schedule...' : 'Activate Scheduled Transfer' }}
        </button>
      </form>
    </section>
  `,
})
export class CreateScheduleCardComponent {
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreateSchedulePayload>();

  protected readonly presets = INTERVAL_PRESETS;
  protected readonly mode = signal<ScheduleDestinationMode>('p2p');
  protected readonly sourceAccountId = signal('');
  protected readonly destinationValue = signal('');
  protected readonly categoryCode = signal('');
  protected readonly amountMinor = signal(0);
  protected readonly intervalSeconds = signal(86400);
  protected readonly nextRunLocal = signal(this.defaultNextRunLocal());
  protected readonly reference = signal('');

  protected readonly eligibleSources = computed(() =>
    this.accounts().filter((a) => a.type !== 'EXTERNAL'),
  );

  constructor() {
    effect(() => {
      const list = this.eligibleSources();
      if (list.length > 0 && !this.sourceAccountId()) {
        const main = list.find((a) => a.type === 'MAIN') ?? list[0];
        this.sourceAccountId.set(main.id);
      }
    });
  }

  protected readonly activeSource = computed(() =>
    this.eligibleSources().find((a) => a.id === this.sourceAccountId()),
  );

  protected readonly activeCurrency = computed<'KES' | 'USD'>(
    () => this.activeSource()?.currency ?? 'KES',
  );

  protected readonly destinationAccounts = computed(() =>
    this.accounts().filter((a) => a.id !== this.sourceAccountId()),
  );

  protected readonly canSubmit = computed(() => {
    if (
      this.submitting() ||
      !this.sourceAccountId() ||
      this.amountMinor() <= 0 ||
      this.intervalSeconds() < 60 ||
      !this.nextRunLocal()
    ) {
      return false;
    }

    if (this.mode() === 'expense') return !!this.categoryCode().trim();
    return !!this.destinationValue().trim();
  });

  protected setMode(next: ScheduleDestinationMode): void {
    this.mode.set(next);
    this.destinationValue.set('');
    this.categoryCode.set(next === 'expense' ? 'RENT' : '');
  }

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const isoNextRun = new Date(this.nextRunLocal()).toISOString();
    const payload: CreateSchedulePayload = {
      source_account_id: this.sourceAccountId(),
      amount_minor: this.amountMinor(),
      currency: this.activeCurrency(),
      interval_seconds: this.intervalSeconds(),
      next_run_at: isoNextRun,
    };

    if (this.reference().trim()) {
      payload.reference = this.reference().trim();
    }

    if (this.mode() === 'p2p') {
      payload.destination_handle = this.destinationValue().trim();
    } else if (this.mode() === 'internal') {
      payload.destination_account_id = this.destinationValue().trim();
    } else {
      payload.destination_category_code = this.categoryCode().trim();
    }

    this.submitted.emit(payload);
    this.amountMinor.set(0);
    this.reference.set('');
  }

  private defaultNextRunLocal(): string {
    const dt = new Date(Date.now() + 3600_000);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }
}
