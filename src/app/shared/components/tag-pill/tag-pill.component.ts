import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';

@Component({
  selector: 'app-tag-pill',
  standalone: true,
  imports: [NgIcon],
  providers: [provideIcons({ lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full border border-jungle-700 bg-jungle-850 px-2.5 py-0.5 text-[11px] font-medium text-mist-100"
    >
      <span class="h-2 w-2 rounded-full shrink-0" [style.background-color]="resolvedColor()"></span>
      <span class="truncate max-w-[120px]">{{ name() }}</span>
      @if (removable()) {
        <button
          type="button"
          (click)="removed.emit()"
          class="text-mist-400 hover:text-red-400 transition-colors cursor-pointer"
          [attr.aria-label]="'Remove ' + name()"
        >
          <ng-icon name="lucideX" class="text-[10px]" />
        </button>
      }
    </span>
  `,
})
export class TagPillComponent {
  readonly name = input.required<string>();
  readonly colorHex = input<string | null>(null);
  readonly removable = input<boolean>(false);

  readonly removed = output<void>();

  protected readonly resolvedColor = computed(() =>
    this.colorHex() && /^#[0-9A-Fa-f]{6}$/.test(this.colorHex()!) ? this.colorHex()! : '#34D399',
  );
}
