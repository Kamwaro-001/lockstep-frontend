import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { MinorCurrencyPipe } from '@shared/pipes/minor-currency.pipe';
import { BudgetListComponent } from '../../components/budget-list/budget-list.component';
import { CreateBudgetCardComponent } from '../../components/create-budget-card/create-budget-card.component';
import { TagManagerCardComponent } from '../../components/tag-manager-card/tag-manager-card.component';
import {
  BudgetRecord,
  BudgetingApiService,
  CreateBudgetPayload,
  CreateTagPayload,
  TagRecord,
} from '../../data-access/budgeting-api.service';

@Component({
  selector: 'app-budgeting-page',
  standalone: true,
  imports: [
    HlmBadgeImports,
    MinorCurrencyPipe,
    TagManagerCardComponent,
    CreateBudgetCardComponent,
    BudgetListComponent,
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

        <!-- Monthly Cap vs Burn Summary Strip -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Total Budgeted Cap ({{ selectedPeriod() || 'All Periods' }})
              </p>
              <p data-money class="font-mono text-xl font-bold text-mist-100 mt-1">
                {{ totalLimitMinor() | minorCurrency: 'KES' }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-jungle-600 bg-jungle-850 text-mint-300 font-mono text-[11px]"
            >
              {{ budgets().length }} {{ budgets().length === 1 ? 'BUDGET' : 'BUDGETS' }}
            </span>
          </div>

          <div
            class="rounded-xl border border-jungle-700 bg-jungle-900 p-4 flex items-center justify-between"
          >
            <div>
              <p class="text-[11px] uppercase tracking-wider text-mist-400 font-semibold">
                Total Tracked Burn
              </p>
              <p data-money class="font-mono text-xl font-bold text-canopy-400 mt-1">
                {{ totalSpentMinor() | minorCurrency: 'KES' }}
              </p>
            </div>
            <span
              hlmBadge
              variant="outline"
              class="border-[#244D3D] bg-[#133A2B] text-[#34D399] font-mono text-[11px]"
            >
              ACTIVE
            </span>
          </div>
        </div>

        <!-- Two-Column Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-5">
            <app-create-budget-card
              class="block"
              [tags]="tags()"
              [defaultPeriod]="currentYearMonth"
              [submitting]="creatingBudget()"
              (submitted)="onCreateBudget($event)"
            />

            <app-tag-manager-card
              class="mt-6 block"
              [tags]="tags()"
              [creating]="creatingTag()"
              [deletingId]="deletingTagId()"
              (created)="onCreateTag($event)"
              (deleteRequested)="onDeleteTag($event)"
            />
          </div>

          <div class="lg:col-span-7">
            <app-budget-list
              [budgets]="budgets()"
              [selectedPeriod]="selectedPeriod()"
              [loading]="loadingBudgets()"
              [deletingId]="deletingBudgetId()"
              (periodChange)="onPeriodChange($event)"
              (deleteRequested)="onDeleteBudget($event)"
            />
          </div>
        </div>
      </main>
    </div>
  `,
})
export class BudgetingPage implements OnInit {
  private readonly budgetingApi = inject(BudgetingApiService);

  readonly currentYearMonth = new Date().toISOString().slice(0, 7);

  readonly tags = signal<TagRecord[]>([]);
  readonly budgets = signal<BudgetRecord[]>([]);
  readonly selectedPeriod = signal<string>(this.currentYearMonth);

  readonly loadingBudgets = signal(false);
  readonly creatingTag = signal(false);
  readonly deletingTagId = signal<string | null>(null);
  readonly creatingBudget = signal(false);
  readonly deletingBudgetId = signal<string | null>(null);
  readonly bannerError = signal<string | null>(null);

  readonly totalLimitMinor = computed(() =>
    this.budgets()
      .filter((b) => b.currency === 'KES')
      .reduce((sum, b) => sum + b.limit_minor, 0),
  );

  readonly totalSpentMinor = computed(() =>
    this.budgets()
      .filter((b) => b.currency === 'KES')
      .reduce((sum, b) => sum + b.spent_minor, 0),
  );

  ngOnInit(): void {
    this.loadTags();
    this.loadBudgets();
  }

  loadTags(): void {
    this.budgetingApi.listTags().subscribe({
      next: (res) => this.tags.set(res.items ?? []),
      error: (err) => this.bannerError.set(this.extractError(err, 'Failed to load tags.')),
    });
  }

  loadBudgets(): void {
    this.loadingBudgets.set(true);
    this.budgetingApi.listBudgets(this.selectedPeriod() || undefined).subscribe({
      next: (res) => {
        this.budgets.set(res.items ?? []);
        this.loadingBudgets.set(false);
      },
      error: (err) => {
        this.loadingBudgets.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to load budgets.'));
      },
    });
  }

  onPeriodChange(period: string): void {
    this.selectedPeriod.set(period);
    this.loadBudgets();
  }

  onCreateTag(payload: CreateTagPayload): void {
    this.creatingTag.set(true);
    this.bannerError.set(null);

    this.budgetingApi.createTag(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingTag.set(false);
        this.tags.update((list) => [...list, created]);
        this.loadTags();
      },
      error: (err) => {
        this.creatingTag.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to create tag.'));
      },
    });
  }

  onDeleteTag(tagId: string): void {
    this.deletingTagId.set(tagId);
    this.bannerError.set(null);

    this.budgetingApi.deleteTag(tagId).subscribe({
      next: () => {
        this.deletingTagId.set(null);
        this.tags.update((list) => list.filter((t) => t.id !== tagId));
        this.budgets.update((list) => list.filter((b) => b.tag_id !== tagId));
        this.loadTags();
        this.loadBudgets();
      },
      error: (err) => {
        this.deletingTagId.set(null);
        this.bannerError.set(this.extractError(err, 'Failed to delete tag.'));
      },
    });
  }

  onCreateBudget(payload: CreateBudgetPayload): void {
    this.creatingBudget.set(true);
    this.bannerError.set(null);

    this.budgetingApi.createBudget(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingBudget.set(false);
        if (!this.selectedPeriod() || this.selectedPeriod() === created.period_month) {
          this.budgets.update((list) => [created, ...list]);
        }
        this.loadBudgets();
      },
      error: (err) => {
        this.creatingBudget.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to create budget.'));
      },
    });
  }

  onDeleteBudget(budgetId: string): void {
    this.deletingBudgetId.set(budgetId);
    this.bannerError.set(null);

    this.budgetingApi.deleteBudget(budgetId).subscribe({
      next: () => {
        this.deletingBudgetId.set(null);
        this.budgets.update((list) => list.filter((b) => b.id !== budgetId));
        this.loadBudgets();
      },
      error: (err) => {
        this.deletingBudgetId.set(null);
        this.bannerError.set(this.extractError(err, 'Failed to delete budget.'));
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
