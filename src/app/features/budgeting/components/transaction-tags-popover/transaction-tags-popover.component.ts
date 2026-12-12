import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTag, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LockstepLoaderComponent } from '@shared/components/lockstep-loader/lockstep-loader.component';
import { TagPillComponent } from '@shared/components/tag-pill/tag-pill.component';
import { BudgetingApiService, TagRecord } from '../../data-access/budgeting-api.service';

@Component({
  selector: 'app-transaction-tags-popover',
  standalone: true,
  imports: [NgIcon, HlmButtonImports, LockstepLoaderComponent, TagPillComponent],
  providers: [provideIcons({ lucideTag, lucidePlus, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative inline-block">
      <button
        hlmBtn
        type="button"
        size="sm"
        variant="outline"
        (click)="toggleOpen()"
        class="h-7 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-200 text-[11px] gap-1 px-2"
      >
        <ng-icon name="lucideTag" class="text-xs text-canopy-400" />
        Tags
        @if (loaded()) {
          <span class="font-mono text-[10px] text-mint-300">({{ attachedTags().length }})</span>
        }
      </button>

      @if (open()) {
        <div
          class="absolute right-0 z-40 mt-1.5 w-64 rounded-xl border border-jungle-700 bg-jungle-900 p-3 shadow-xl space-y-2.5 text-left"
        >
          <div class="flex items-center justify-between border-b border-jungle-700/70 pb-1.5">
            <span class="text-[11px] font-semibold text-mist-100">Transaction Tags</span>
            <button
              type="button"
              (click)="open.set(false)"
              class="text-mist-400 hover:text-mist-100"
              aria-label="Close tags popover"
            >
              <ng-icon name="lucideX" class="text-xs" />
            </button>
          </div>

          @if (loading()) {
            <div class="flex justify-center py-2">
              <app-lockstep-loader [size]="32" label="Loading tags..." />
            </div>
          } @else {
            <!-- Attached Tags -->
            <div class="flex flex-wrap gap-1.5">
              @for (tag of attachedTags(); track tag.id) {
                <app-tag-pill
                  [name]="tag.name"
                  [colorHex]="tag.color_hex"
                  [removable]="!busy()"
                  (removed)="onDetach(tag.id)"
                />
              } @empty {
                <p class="text-[11px] text-mist-500">No tags attached yet.</p>
              }
            </div>

            <!-- Attach Available Tag -->
            @if (unattachedTags().length > 0) {
              <div class="pt-1.5 border-t border-jungle-700/70 flex items-center gap-1.5">
                <select
                  aria-label="Select tag to attach"
                  [value]="selectedTagId()"
                  (change)="selectedTagId.set($any($event.target).value)"
                  class="h-7 flex-1 rounded-md border border-jungle-700 bg-jungle-850 px-2 text-[11px] text-mist-100 focus:outline-none focus:ring-1 focus:ring-canopy-400"
                >
                  <option value="" disabled>Add tag...</option>
                  @for (tag of unattachedTags(); track tag.id) {
                    <option [value]="tag.id">{{ tag.name }}</option>
                  }
                </select>

                <button
                  hlmBtn
                  type="button"
                  size="sm"
                  [disabled]="!selectedTagId() || busy()"
                  (click)="onAttach()"
                  class="h-7 px-2 bg-canopy-500 hover:bg-canopy-400 text-mist-100 text-[11px]"
                >
                  <ng-icon name="lucidePlus" class="text-xs" />
                </button>
              </div>
            }
          }

          @if (errorMsg()) {
            <p class="text-[10px] text-red-400">{{ errorMsg() }}</p>
          }
        </div>
      }
    </div>
  `,
})
export class TransactionTagsPopoverComponent {
  private readonly budgetingApi = inject(BudgetingApiService);

  readonly transactionId = input.required<string>();
  readonly availableTags = input<TagRecord[]>([]);

  protected readonly open = signal(false);
  protected readonly loaded = signal(false);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly attachedTags = signal<TagRecord[]>([]);
  protected readonly selectedTagId = signal('');
  protected readonly errorMsg = signal<string | null>(null);

  protected readonly unattachedTags = computed(() => {
    const attachedIds = new Set(this.attachedTags().map((t) => t.id));
    return this.availableTags().filter((t) => !attachedIds.has(t.id));
  });

  protected toggleOpen(): void {
    const next = !this.open();
    this.open.set(next);
    if (next && !this.loaded()) {
      this.fetchAttached();
    }
  }

  private fetchAttached(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.budgetingApi.listTransactionTags(this.transactionId()).subscribe({
      next: (res) => {
        this.attachedTags.set(res.tags ?? []);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('Could not load transaction tags.');
      },
    });
  }

  protected onAttach(): void {
    const tagId = this.selectedTagId();
    if (!tagId || this.busy()) return;

    this.busy.set(true);
    this.errorMsg.set(null);
    this.budgetingApi
      .attachTransactionTags(this.transactionId(), [tagId], crypto.randomUUID())
      .subscribe({
        next: (res) => {
          this.attachedTags.set(res.tags ?? []);
          this.selectedTagId.set('');
          this.busy.set(false);
        },
        error: () => {
          this.busy.set(false);
          this.errorMsg.set('Failed to attach tag.');
        },
      });
  }

  protected onDetach(tagId: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.errorMsg.set(null);

    this.budgetingApi.detachTransactionTag(this.transactionId(), tagId).subscribe({
      next: () => {
        this.attachedTags.update((list) => list.filter((t) => t.id !== tagId));
        this.busy.set(false);
      },
      error: () => {
        this.busy.set(false);
        this.errorMsg.set('Failed to detach tag.');
      },
    });
  }
}
