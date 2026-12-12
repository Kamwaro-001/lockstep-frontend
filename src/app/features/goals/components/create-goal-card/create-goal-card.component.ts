import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePiggyBank } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { MoneyInputComponent } from '@shared/components/money-input/money-input.component';
import { CreateGoalPayload } from '../../data-access/goals-api.service';

@Component({
  selector: 'app-create-goal-card',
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
  providers: [provideIcons({ lucidePiggyBank })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucidePiggyBank" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Create Savings Goal</h2>
        </div>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <div hlmField>
          <label hlmLabel for="goal-name" class="text-xs text-mist-100">Goal Name</label>
          <input
            hlmInput
            id="goal-name"
            name="goalName"
            type="text"
            required
            placeholder="Emergency fund, Laptop upgrade"
            [ngModel]="name()"
            (ngModelChange)="name.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div hlmField>
            <label hlmLabel for="goal-currency" class="text-xs text-mist-100">Currency</label>
            <select
              id="goal-currency"
              name="goalCurrency"
              [ngModel]="currency()"
              (ngModelChange)="currency.set($event)"
              class="h-9 w-full rounded-md border border-jungle-700 bg-jungle-850 px-3 font-mono text-xs text-mist-100 focus:outline-none focus:ring-2 focus:ring-canopy-400"
            >
              <option value="KES">KES</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <div hlmField>
            <label hlmLabel for="goal-date" class="text-xs text-mist-100">
              Target Date (Optional)
            </label>
            <input
              hlmInput
              id="goal-date"
              name="goalDate"
              type="date"
              [ngModel]="targetDate()"
              (ngModelChange)="targetDate.set($event)"
              class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
            />
          </div>
        </div>

        <div hlmField>
          <label hlmLabel for="goal-target" class="text-xs text-mist-100">Target Amount</label>
          <app-money-input
            inputId="goal-target"
            [currency]="currency()"
            [(minorUnits)]="targetMinor"
          />
        </div>

        <p class="text-[11px] text-mist-400">
          Automatically provisions a dedicated vault ledger account for this goal.
        </p>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-10 bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold"
        >
          {{ submitting() ? 'Provisioning Vault...' : 'Create Savings Goal' }}
        </button>
      </form>
    </section>
  `,
})
export class CreateGoalCardComponent {
  readonly submitting = input<boolean>(false);
  readonly submitted = output<CreateGoalPayload>();

  protected readonly name = signal('');
  protected readonly currency = signal<'KES' | 'USD'>('KES');
  protected readonly targetDate = signal('');
  protected readonly targetMinor = signal(0);

  protected readonly canSubmit = computed(
    () => !this.submitting() && !!this.name().trim() && this.targetMinor() > 0,
  );

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreateGoalPayload = {
      name: this.name().trim(),
      target_minor: this.targetMinor(),
      currency: this.currency(),
    };

    if (this.targetDate()) {
      payload.target_date = this.targetDate();
    }

    this.submitted.emit(payload);
    this.name.set('');
    this.targetDate.set('');
    this.targetMinor.set(0);
  }
}
