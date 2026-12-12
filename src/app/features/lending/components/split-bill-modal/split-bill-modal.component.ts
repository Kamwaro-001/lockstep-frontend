import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideSplit, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';

export interface SplitParticipantDraft {
  id: string;
  type: 'handle' | 'external';
  identifier: string;
  shareMinor: number;
}

export interface CreateSplitPayload {
  title: string;
  total_minor: number;
  currency: 'KES' | 'USD';
  paid_from_account_id: string;
  due_at?: string;
  generate_payment_links: boolean;
  participants: Array<{
    handle?: string;
    external_name?: string;
    share_minor: number;
  }>;
}

@Component({
  selector: 'app-split-bill-modal',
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
  providers: [provideIcons({ lucideSplit, lucidePlus, lucideTrash2, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-jungle-950/80 backdrop-blur-xs p-4 overflow-y-auto"
      >
        <section
          hlmCard
          class="w-full max-w-2xl bg-jungle-900 border-jungle-700 p-6 space-y-5 my-8"
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div
                class="h-9 w-9 rounded-lg bg-jungle-850 border border-jungle-700 flex items-center justify-center text-canopy-400"
              >
                <ng-icon name="lucideSplit" class="text-lg" />
              </div>
              <div>
                <h2 class="text-base font-bold text-mist-100">Split a Bill</h2>
                <p class="text-xs text-mist-400">Generate per-participant IOUs & payment links</p>
              </div>
            </div>

            <button
              type="button"
              (click)="close()"
              class="text-mist-400 hover:text-mist-100 p-1 rounded"
              aria-label="Close modal"
            >
              <ng-icon name="lucideX" />
            </button>
          </div>

          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <!-- Title & Paid-From Account -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div hlmField>
                <label hlmLabel for="split-title" class="text-xs text-mist-100"
                  >Expense Title</label
                >
                <input
                  hlmInput
                  id="split-title"
                  name="splitTitle"
                  type="text"
                  required
                  placeholder="Dinner at Java House"
                  [ngModel]="title()"
                  (ngModelChange)="title.set($event)"
                  class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
                />
              </div>

              <div hlmField>
                <label hlmLabel for="split-account" class="text-xs text-mist-100">
                  Paid From Account (Sets Currency)
                </label>
                <select
                  id="split-account"
                  name="splitAccount"
                  [ngModel]="paidFromAccountId()"
                  (ngModelChange)="paidFromAccountId.set($event)"
                  class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
                >
                  @for (acc of eligibleAccounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} ({{ acc.currency }})</option>
                  }
                </select>
              </div>
            </div>

            <!-- Total Bill & Due Date -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div hlmField>
                <label hlmLabel for="split-total" class="text-xs text-mist-100"
                  >Total Bill Amount</label
                >
                <app-money-input
                  inputId="split-total"
                  [currency]="activeCurrency()"
                  [(minorUnits)]="totalMinor"
                />
              </div>

              <div hlmField>
                <label hlmLabel for="split-due" class="text-xs text-mist-100"
                  >Due Date (Optional)</label
                >
                <input
                  hlmInput
                  id="split-due"
                  name="splitDue"
                  type="date"
                  [ngModel]="dueDate()"
                  (ngModelChange)="dueDate.set($event)"
                  class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
                />
              </div>
            </div>

            <!-- Participants List -->
            <div class="space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="text-xs font-semibold text-mist-100">
                  Participants ({{ participants().length }})
                </label>

                <div class="flex items-center gap-2">
                  <button
                    hlmBtn
                    type="button"
                    size="sm"
                    variant="outline"
                    [disabled]="totalMinor() <= 0 || participants().length === 0"
                    (click)="splitEvenly()"
                    class="h-7 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mint-300 text-[11px]"
                  >
                    Split Evenly (Incl. Me)
                  </button>

                  <button
                    hlmBtn
                    type="button"
                    size="sm"
                    variant="outline"
                    (click)="addParticipant()"
                    class="h-7 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-100 text-[11px] gap-1"
                  >
                    <ng-icon name="lucidePlus" class="text-xs" />
                    Add Person
                  </button>
                </div>
              </div>

              <div class="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                @for (p of participants(); track p.id; let idx = $index) {
                  <div
                    class="rounded-lg border border-jungle-700 bg-jungle-850/80 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <!-- Type Toggle -->
                    <div
                      class="sm:col-span-3 flex rounded-md border border-jungle-700 bg-jungle-900 p-0.5 text-[11px]"
                    >
                      <button
                        type="button"
                        (click)="updateParticipant(p.id, { type: 'handle' })"
                        [class]="
                          p.type === 'handle'
                            ? 'flex-1 rounded bg-jungle-800 py-1 font-medium text-mint-300'
                            : 'flex-1 py-1 text-mist-400'
                        "
                      >
                        @Handle
                      </button>
                      <button
                        type="button"
                        (click)="updateParticipant(p.id, { type: 'external' })"
                        [class]="
                          p.type === 'external'
                            ? 'flex-1 rounded bg-jungle-800 py-1 font-medium text-mint-300'
                            : 'flex-1 py-1 text-mist-400'
                        "
                      >
                        Name
                      </button>
                    </div>

                    <!-- Identifier -->
                    <div class="sm:col-span-4">
                      <input
                        hlmInput
                        [name]="'participant-id-' + p.id"
                        type="text"
                        [placeholder]="p.type === 'handle' ? '@sam' : 'Alex'"
                        [ngModel]="p.identifier"
                        (ngModelChange)="updateParticipant(p.id, { identifier: $event })"
                        class="h-9 bg-jungle-900 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
                      />
                    </div>

                    <!-- Share Minor -->
                    <div class="sm:col-span-4">
                      <app-money-input
                        [inputId]="'participant-share-' + p.id"
                        [currency]="activeCurrency()"
                        [minorUnits]="p.shareMinor"
                        (minorUnitsChange)="updateParticipant(p.id, { shareMinor: $event })"
                      />
                    </div>

                    <!-- Remove -->
                    <div class="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        [disabled]="participants().length <= 1"
                        (click)="removeParticipant(p.id)"
                        class="p-1.5 text-mist-400 hover:text-red-400 disabled:opacity-30"
                        aria-label="Remove participant"
                      >
                        <ng-icon name="lucideTrash2" />
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Allocation Summary -->
            <div
              class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-3.5 space-y-1.5 font-mono text-xs"
            >
              <div class="flex items-center justify-between text-mist-400">
                <span>Participants Owed Total</span>
                <span class="text-mint-300">{{
                  participantsSumMinor() | minorCurrency: activeCurrency()
                }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-mist-400">Your Remainder Portion</span>
                <span
                  [class]="
                    creatorRemainderMinor() < 0
                      ? 'font-bold text-red-400'
                      : 'font-bold text-canopy-400'
                  "
                >
                  {{ creatorRemainderMinor() | minorCurrency: activeCurrency() }}
                </span>
              </div>
              @if (creatorRemainderMinor() < 0) {
                <p class="font-sans text-[11px] text-red-400 pt-1">
                  Participant shares cannot exceed the total bill amount.
                </p>
              }
            </div>

            <!-- Generate Payment Links Toggle -->
            <label
              class="flex items-center justify-between rounded-lg border border-jungle-700 bg-jungle-850/70 px-3.5 py-2.5 text-xs text-mist-100 cursor-pointer select-none"
            >
              <span>Auto-generate payment links for each participant IOU</span>
              <input
                type="checkbox"
                name="splitGenLinks"
                [ngModel]="generatePaymentLinks()"
                (ngModelChange)="generatePaymentLinks.set($event)"
                class="rounded border-jungle-600 bg-jungle-900 text-canopy-500"
              />
            </label>

            <div class="flex items-center justify-end gap-3 pt-1">
              <button
                hlmBtn
                type="button"
                variant="outline"
                (click)="close()"
                class="border-jungle-700 bg-jungle-850 text-mist-100"
              >
                Cancel
              </button>
              <button
                hlmBtn
                type="submit"
                [disabled]="!canSubmit()"
                class="bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
              >
                {{ submitting() ? 'Creating Split...' : 'Create Split & IOUs' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
})
export class SplitBillModalComponent {
  readonly open = model<boolean>(false);
  readonly accounts = input.required<WalletAccount[]>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreateSplitPayload>();

  protected readonly title = signal('');
  protected readonly paidFromAccountId = signal('');
  protected readonly totalMinor = signal(0);
  protected readonly dueDate = signal('');
  protected readonly generatePaymentLinks = signal(true);
  protected readonly participants = signal<SplitParticipantDraft[]>([
    { id: crypto.randomUUID(), type: 'handle', identifier: '', shareMinor: 0 },
  ]);

  protected readonly eligibleAccounts = computed(() =>
    this.accounts().filter((a) => a.type !== 'EXTERNAL'),
  );

  constructor() {
    effect(() => {
      const list = this.eligibleAccounts();
      if (list.length > 0 && !this.paidFromAccountId()) {
        const main = list.find((a) => a.type === 'MAIN') ?? list[0];
        this.paidFromAccountId.set(main.id);
      }
    });
  }

  protected readonly activeCurrency = computed<'KES' | 'USD'>(() => {
    const acc = this.eligibleAccounts().find((a) => a.id === this.paidFromAccountId());
    return acc?.currency ?? 'KES';
  });

  protected readonly participantsSumMinor = computed(() =>
    this.participants().reduce((sum, p) => sum + (p.shareMinor || 0), 0),
  );

  protected readonly creatorRemainderMinor = computed(
    () => this.totalMinor() - this.participantsSumMinor(),
  );

  protected readonly canSubmit = computed(() => {
    if (
      this.submitting() ||
      !this.title().trim() ||
      !this.paidFromAccountId() ||
      this.totalMinor() <= 0 ||
      this.creatorRemainderMinor() < 0 ||
      this.participants().length === 0
    ) {
      return false;
    }

    return this.participants().every((p) => p.identifier.trim().length > 0 && p.shareMinor > 0);
  });

  protected addParticipant(): void {
    this.participants.update((list) => [
      ...list,
      { id: crypto.randomUUID(), type: 'handle', identifier: '', shareMinor: 0 },
    ]);
  }

  protected removeParticipant(id: string): void {
    this.participants.update((list) => list.filter((p) => p.id !== id));
  }

  protected updateParticipant(id: string, patch: Partial<SplitParticipantDraft>): void {
    this.participants.update((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  protected splitEvenly(): void {
    const list = this.participants();
    const total = this.totalMinor();
    if (total <= 0 || list.length === 0) return;

    const headcount = list.length + 1;
    const perPerson = Math.floor(total / headcount);
    this.participants.set(list.map((p) => ({ ...p, shareMinor: perPerson })));
  }

  protected close(): void {
    this.open.set(false);
  }

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreateSplitPayload = {
      title: this.title().trim(),
      total_minor: this.totalMinor(),
      currency: this.activeCurrency(),
      paid_from_account_id: this.paidFromAccountId(),
      generate_payment_links: this.generatePaymentLinks(),
      participants: this.participants().map((p) =>
        p.type === 'handle'
          ? { handle: p.identifier.trim(), share_minor: p.shareMinor }
          : { external_name: p.identifier.trim(), share_minor: p.shareMinor },
      ),
    };

    if (this.dueDate()) {
      payload.due_at = `${this.dueDate()}T00:00:00Z`;
    }

    this.submitted.emit(payload);
    this.title.set('');
    this.totalMinor.set(0);
    this.dueDate.set('');
    this.participants.set([
      { id: crypto.randomUUID(), type: 'handle', identifier: '', shareMinor: 0 },
    ]);
  }
}
