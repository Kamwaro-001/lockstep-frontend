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
import { lucideGauge } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { CreateBudgetPayload, TagRecord } from '../../data-access/budgeting-api.service';

export type BudgetScopeType = 'category' | 'tag';

@Component({
  selector: 'app-create-budget-card',
  standalone: true,
  imports: [
    FormsModule,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmFieldImports,
    MoneyInputComponent,
  ],
  providers: [provideIcons({ lucideGauge })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideGauge" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Create Monthly Budget</h2>
        </div>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Scope Switcher: Category vs Tag -->
        <div hlmField>
          <label hlmLabel class="text-xs text-mist-100">Budget Target Scope</label>
          <div
            class="grid grid-cols-2 rounded-md border border-jungle-700 bg-jungle-850 p-1 text-xs"
          >
            <button
              type="button"
              (click)="scopeType.set('category')"
              [class]="
                scopeType() === 'category'
                  ? 'rounded bg-canopy-500 py-1.5 font-semibold text-mist-100'
                  : 'py-1.5 text-mist-400 hover:text-mist-100'
              "
            >
              Expense Category
            </button>
            <button
              type="button"
              (click)="scopeType.set('tag')"
              [class]="
                scopeType() === 'tag'
                  ? 'rounded bg-canopy-500 py-1.5 font-semibold text-mist-100'
                  : 'py-1.5 text-mist-400 hover:text-mist-100'
              "
            >
              Custom Tag
            </button>
          </div>
        </div>

        <!-- Category Code or Tag Selector -->
        @if (scopeType() === 'category') {
          <div hlmField>
            <label hlmLabel for="budget-category" class="text-xs text-mist-100">
              Expense Category Code
            </label>
            <input
              hlmInput
              id="budget-category"
              name="budgetCategory"
              type="text"
              placeholder="FOOD"
              [ngModel]="categoryCode()"
              (ngModelChange)="categoryCode.set($event.toUpperCase())"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100 placeholder:text-mist-600"
            />
          </div>
        } @else {
          <div hlmField>
            <label hlmLabel for="budget-tag" class="text-xs text-mist-100">Target Tag</label>
            <select
              id="budget-tag"
              name="budgetTag"
              [ngModel]="selectedTagId()"
              (ngModelChange)="selectedTagId.set($event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              @if (tags().length === 0) {
                <option value="" disabled>Create a tag above first</option>
              }
              @for (tag of tags(); track tag.id) {
                <option [value]="tag.id">{{ tag.name }}</option>
              }
            </select>
          </div>
        }

        <!-- Period Month & Currency -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel for="budget-period" class="text-xs text-mist-100"
              >Period (YYYY-MM)</label
            >
            <input
              hlmInput
              id="budget-period"
              name="budgetPeriod"
              type="month"
              required
              [ngModel]="periodMonth()"
              (ngModelChange)="periodMonth.set($event)"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
            />
          </div>

          <div hlmField>
            <label hlmLabel for="budget-currency" class="text-xs text-mist-100">Currency</label>
            <select
              id="budget-currency"
              name="budgetCurrency"
              [ngModel]="currency()"
              (ngModelChange)="currency.set($event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 font-mono text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              <option value="KES">KES</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <!-- Monthly Spending Cap -->
        <div hlmField>
          <label hlmLabel for="budget-limit" class="text-xs text-mist-100"
            >Monthly Spending Cap</label
          >
          <app-money-input
            inputId="budget-limit"
            [currency]="currency()"
            [(minorUnits)]="limitMinor"
          />
        </div>

        <!-- Alert Thresholds -->
        <div hlmField>
          <label hlmLabel for="budget-thresholds" class="text-xs text-mist-100">
            Alert Thresholds (% comma-separated)
          </label>
          <input
            hlmInput
            id="budget-thresholds"
            name="budgetThresholds"
            type="text"
            placeholder="80, 100"
            [ngModel]="thresholdsInput()"
            (ngModelChange)="thresholdsInput.set($event)"
            class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
          />
        </div>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
        >
          {{ submitting() ? 'Saving Budget...' : 'Set Monthly Budget' }}
        </button>
      </form>
    </section>
  `,
})
export class CreateBudgetCardComponent {
  readonly tags = input.required<TagRecord[]>();
  readonly defaultPeriod = input.required<string>();
  readonly submitting = input<boolean>(false);

  readonly submitted = output<CreateBudgetPayload>();

  protected readonly scopeType = signal<BudgetScopeType>('category');
  protected readonly categoryCode = signal('FOOD');
  protected readonly selectedTagId = signal('');
  protected readonly periodMonth = signal('');
  protected readonly currency = signal<'KES' | 'USD'>('KES');
  protected readonly limitMinor = signal(0);
  protected readonly thresholdsInput = signal('80, 100');

  constructor() {
    effect(() => {
      const def = this.defaultPeriod();
      if (def && !this.periodMonth()) {
        this.periodMonth.set(def);
      }
    });

    effect(() => {
      const list = this.tags();
      if (list.length > 0 && !list.some((t) => t.id === this.selectedTagId())) {
        this.selectedTagId.set(list[0].id);
      }
    });
  }

  protected readonly parsedThresholds = computed(() =>
    this.thresholdsInput()
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 100),
  );

  protected readonly canSubmit = computed(() => {
    if (this.submitting() || !/^\d{4}-\d{2}$/.test(this.periodMonth()) || this.limitMinor() <= 0) {
      return false;
    }

    if (this.scopeType() === 'category') {
      return !!this.categoryCode().trim();
    }
    return !!this.selectedTagId();
  });

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreateBudgetPayload = {
      period_month: this.periodMonth(),
      limit_minor: this.limitMinor(),
      currency: this.currency(),
    };

    if (this.scopeType() === 'category') {
      payload.category_code = this.categoryCode().trim();
    } else {
      payload.tag_id = this.selectedTagId();
    }

    const thresholds = this.parsedThresholds();
    if (thresholds.length > 0) {
      payload.alert_thresholds = thresholds;
    }

    this.submitted.emit(payload);
    this.limitMinor.set(0);
  }
}
