import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { LedgerApiService } from '@features/ledger/data-access/ledger-api.service';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { CreateGoalCardComponent } from '../../components/create-goal-card/create-goal-card.component';
import {
  GoalTransferDirection,
  GoalTransferModalComponent,
  GoalTransferSubmission,
} from '../../components/goal-transfer-modal/goal-transfer-modal.component';
import {
  GoalFilterStatus,
  GoalsListComponent,
} from '../../components/goals-list/goals-list.component';
import {
  CreateGoalPayload,
  GoalsApiService,
  GoalStatus,
  SavingsGoalRecord,
} from '../../data-access/goals-api.service';

@Component({
  selector: 'app-goals-page',
  standalone: true,
  imports: [
    HlmBadgeImports,
    MinorCurrencyPipe,
    CreateGoalCardComponent,
    GoalsListComponent,
    GoalTransferModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-4 pb-24 space-y-6 md:p-6 md:pb-6">
        @if (bannerError()) {
          <div
            class="rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-2.5 text-xs text-red-300 flex items-center justify-between"
          >
            <span>{{ bannerError() }}</span>
            <button type="button" (click)="bannerError.set(null)" class="underline ml-4">
              Dismiss
            </button>
          </div>
        }

        <!-- Total Saved vs Target Strip -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Total Saved Across Active/Completed Goals
              </p>
              <p data-money class="font-mono text-xl font-bold text-canopy-400 mt-1">
                {{ totalSavedMinor() | minorCurrency: 'KES' }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[11px]"
            >
              VAULTED
            </span>
          </div>

          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Combined Goal Targets
              </p>
              <p data-money class="font-mono text-xl font-bold text-mist-100 mt-1">
                {{ totalTargetMinor() | minorCurrency: 'KES' }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-jungle-600 bg-jungle-850 text-mint-300 font-mono text-[11px]"
            >
              {{ goals().length }} {{ goals().length === 1 ? 'GOAL' : 'GOALS' }}
            </span>
          </div>
        </div>

        <!-- Two-Column Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-5">
            <app-create-goal-card
              [submitting]="creatingGoal()"
              (submitted)="onCreateGoal($event)"
            />
          </div>

          <div class="lg:col-span-7">
            <app-goals-list
              [goals]="goals()"
              [selectedStatus]="selectedStatus()"
              [loading]="loadingGoals()"
              [cancelingId]="cancelingGoalId()"
              (statusChange)="onStatusChange($event)"
              (contributeRequested)="openTransferModal($event, 'contribute')"
              (withdrawRequested)="openTransferModal($event, 'withdraw')"
              (cancelRequested)="onCancelGoal($event)"
            />
          </div>
        </div>
      </main>

      <!-- Contribute / Withdraw Modal -->
      <app-goal-transfer-modal
        [(open)]="transferModalOpen"
        [goal]="activeGoal()"
        [direction]="transferDirection()"
        [accounts]="accounts()"
        [submitting]="transferring()"
        (confirmed)="onConfirmTransfer($event)"
      />
    </div>
  `,
})
export class GoalsPage implements OnInit {
  private readonly ledgerApi = inject(LedgerApiService);
  private readonly goalsApi = inject(GoalsApiService);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly goals = signal<SavingsGoalRecord[]>([]);
  readonly selectedStatus = signal<GoalFilterStatus>('ALL');

  readonly loadingGoals = signal(false);
  readonly creatingGoal = signal(false);
  readonly transferring = signal(false);
  readonly cancelingGoalId = signal<string | null>(null);

  readonly transferModalOpen = signal(false);
  readonly activeGoal = signal<SavingsGoalRecord | null>(null);
  readonly transferDirection = signal<GoalTransferDirection>('contribute');
  readonly bannerError = signal<string | null>(null);

  readonly totalSavedMinor = computed(() =>
    this.goals()
      .filter((g) => g.currency === 'KES' && g.status !== 'CANCELLED')
      .reduce((sum, g) => sum + g.saved_minor, 0),
  );

  readonly totalTargetMinor = computed(() =>
    this.goals()
      .filter((g) => g.currency === 'KES' && g.status !== 'CANCELLED')
      .reduce((sum, g) => sum + g.target_minor, 0),
  );

  ngOnInit(): void {
    this.loadAccounts();
    this.loadGoals();
  }

  loadAccounts(): void {
    this.ledgerApi.getAccounts().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.accounts ?? []);
        this.accounts.set(list);
      },
      error: () => this.bannerError.set('Failed to load wallet accounts.'),
    });
  }

  // loadGoals(): void {
  //   this.loadingGoals.set(true);
  //   const status = this.selectedStatus() === 'ALL' ? undefined : this.selectedStatus();
  //   this.goalsApi.listGoals(status).subscribe({
  //     next: (res) => {
  //       const list = res.items ?? res.goals ?? [];
  //       this.goals.set(list);
  //       this.loadingGoals.set(false);
  //     },
  //     error: (err) => {
  //       this.loadingGoals.set(false);
  //       this.bannerError.set(this.extractError(err, 'Failed to load savings goals.'));
  //     },
  //   });
  // }

  loadGoals(): void {
    this.loadingGoals.set(true);
    const currentFilter = this.selectedStatus();
    const status: GoalStatus | undefined = currentFilter === 'ALL' ? undefined : currentFilter;

    this.goalsApi.listGoals(status).subscribe({
      next: (res) => {
        const list = res.items ?? res.goals ?? [];
        this.goals.set(list);
        this.loadingGoals.set(false);
      },
      error: (err) => {
        this.loadingGoals.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to load savings goals.'));
      },
    });
  }

  onStatusChange(status: GoalFilterStatus): void {
    this.selectedStatus.set(status);
    this.loadGoals();
  }

  onCreateGoal(payload: CreateGoalPayload): void {
    this.creatingGoal.set(true);
    this.bannerError.set(null);

    this.goalsApi.createGoal(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingGoal.set(false);
        this.goals.update((list) => [created, ...list]);
        this.loadAccounts();
      },
      error: (err) => {
        this.creatingGoal.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to create savings goal.'));
      },
    });
  }

  openTransferModal(goal: SavingsGoalRecord, direction: GoalTransferDirection): void {
    this.activeGoal.set(goal);
    this.transferDirection.set(direction);
    this.transferModalOpen.set(true);
  }

  onConfirmTransfer(sub: GoalTransferSubmission): void {
    this.transferring.set(true);
    this.bannerError.set(null);

    const request$ =
      sub.direction === 'contribute'
        ? this.goalsApi.contribute(
            sub.goalId,
            {
              amount_minor: sub.amountMinor,
              ...(sub.accountId ? { source_account_id: sub.accountId } : {}),
            },
            sub.pin,
            sub.idempotencyKey,
          )
        : this.goalsApi.withdraw(
            sub.goalId,
            {
              amount_minor: sub.amountMinor,
              ...(sub.accountId ? { destination_account_id: sub.accountId } : {}),
            },
            sub.pin,
            sub.idempotencyKey,
          );

    request$.subscribe({
      next: (updated) => {
        this.transferring.set(false);
        this.transferModalOpen.set(false);
        this.activeGoal.set(null);
        this.goals.update((list) => list.map((g) => (g.id === sub.goalId ? updated : g)));
        this.loadGoals();
        this.loadAccounts();
      },
      error: (err) => {
        this.transferring.set(false);
        this.bannerError.set(this.extractError(err, 'Goal vault transfer failed.'));
      },
    });
  }

  onCancelGoal(goalId: string): void {
    this.cancelingGoalId.set(goalId);
    this.bannerError.set(null);

    this.goalsApi.cancelGoal(goalId, crypto.randomUUID()).subscribe({
      next: (updated) => {
        this.cancelingGoalId.set(null);
        this.goals.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
      },
      error: (err) => {
        this.cancelingGoalId.set(null);
        this.bannerError.set(this.extractError(err, 'Could not cancel savings goal.'));
      },
    });
  }

  private extractError(err: unknown, fallback: string): string {
    const body = (err as { error?: { error?: string | { message?: string }; message?: string } })
      ?.error;
    if (!body) return fallback;
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (typeof body.message === 'string') return body.message;
    if (typeof body.error === 'string') return body.error;
    return fallback;
  }
}
