import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTags } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { TagPillComponent } from '@shared/components/tag-pill/tag-pill.component';
import { CreateTagPayload, TagRecord } from '../../data-access/budgeting-api.service';

const PRESET_SWATCHES = ['#34D399', '#38BDF8', '#FBBF24', '#F87171', '#A78BFA', '#FB923C'];

@Component({
  selector: 'app-tag-manager-card',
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
    TagPillComponent,
  ],
  providers: [provideIcons({ lucideTags, lucidePlus })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard class="bg-jungle-900 border-jungle-700 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideTags" class="text-canopy-400 text-lg" />
          <h2 class="text-base font-semibold text-mist-100">Custom Tags</h2>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 font-mono text-[11px] text-mint-300"
        >
          {{ tags().length }} {{ tags().length === 1 ? 'tag' : 'tags' }}
        </span>
      </div>

      <form (ngSubmit)="onSubmit()" class="space-y-3.5">
        <div hlmField>
          <label hlmLabel for="tag-name" class="text-xs text-mist-100">Tag Name</label>
          <input
            hlmInput
            id="tag-name"
            name="tagName"
            type="text"
            maxlength="64"
            required
            placeholder="Coffee, Work Trip, Groceries"
            [ngModel]="name()"
            (ngModelChange)="name.set($event)"
            class="bg-jungle-850 border-jungle-700 text-xs text-mist-100 placeholder:text-mist-600"
          />
        </div>

        <div hlmField>
          <div class="flex items-center justify-between">
            <label hlmLabel for="tag-color" class="text-xs text-mist-100">Swatch Color</label>
            <div class="flex items-center gap-1.5">
              @for (hex of swatches; track hex) {
                <button
                  type="button"
                  (click)="colorHex.set(hex)"
                  class="h-4 w-4 rounded-full border transition-transform cursor-pointer"
                  [style.background-color]="hex"
                  [class]="colorHex() === hex ? 'scale-125 border-mist-100' : 'border-jungle-700'"
                  [attr.aria-label]="'Select color ' + hex"
                ></button>
              }
            </div>
          </div>

          <input
            hlmInput
            id="tag-color"
            name="tagColor"
            type="text"
            maxlength="7"
            placeholder="#34D399"
            [ngModel]="colorHex()"
            (ngModelChange)="colorHex.set($event)"
            class="bg-jungle-850 border-jungle-700 font-mono text-xs text-mist-100"
          />
        </div>

        <button
          hlmBtn
          type="submit"
          [disabled]="!canSubmit()"
          class="w-full h-9 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-xs font-semibold gap-1.5"
        >
          <ng-icon name="lucidePlus" class="text-xs" />
          {{ creating() ? 'Creating Tag...' : 'Create Tag' }}
        </button>
      </form>

      <!-- Existing Tags List -->
      <div class="pt-2 border-t border-jungle-700/70">
        @if (tags().length > 0) {
          <div class="flex flex-wrap gap-2">
            @for (tag of tags(); track tag.id) {
              <app-tag-pill
                [name]="tag.name"
                [colorHex]="tag.color_hex"
                [removable]="deletingId() !== tag.id"
                (removed)="deleteRequested.emit(tag.id)"
              />
            }
          </div>
        } @else {
          <p class="text-[11px] text-mist-500 text-center py-3">
            No custom tags yet. Create tags above to label ledger transactions or scope budgets.
          </p>
        }
      </div>
    </section>
  `,
})
export class TagManagerCardComponent {
  readonly tags = input.required<TagRecord[]>();
  readonly creating = input<boolean>(false);
  readonly deletingId = input<string | null>(null);

  readonly created = output<CreateTagPayload>();
  readonly deleteRequested = output<string>();

  protected readonly swatches = PRESET_SWATCHES;
  protected readonly name = signal('');
  protected readonly colorHex = signal('#34D399');

  protected readonly canSubmit = computed(() => {
    const trimmedName = this.name().trim();
    const hex = this.colorHex().trim();
    if (this.creating() || !trimmedName) return false;
    return hex === '' || /^#[0-9A-Fa-f]{6}$/.test(hex);
  });

  protected onSubmit(): void {
    if (!this.canSubmit()) return;

    const payload: CreateTagPayload = { name: this.name().trim() };
    const hex = this.colorHex().trim();
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      payload.color_hex = hex.toUpperCase();
    }

    this.created.emit(payload);
    this.name.set('');
  }
}
