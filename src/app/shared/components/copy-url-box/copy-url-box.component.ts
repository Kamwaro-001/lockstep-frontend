import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-copy-url-box',
  standalone: true,
  imports: [NgIcon, HlmButtonImports],
  providers: [provideIcons({ lucideCopy, lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex items-center justify-between gap-2 rounded-lg border border-jungle-700 bg-jungle-950/90 px-3 py-2"
    >
      <span class="font-mono text-xs text-mint-300 truncate select-all">{{ url() }}</span>
      <button
        hlmBtn
        type="button"
        size="sm"
        variant="outline"
        (click)="copyToClipboard()"
        class="h-7 shrink-0 border-jungle-700 bg-jungle-850 hover:bg-jungle-800 text-mist-100 text-[11px] gap-1.5"
      >
        <ng-icon
          [name]="copied() ? 'lucideCheck' : 'lucideCopy'"
          [class.text-canopy-400]="copied()"
        />
        {{ copied() ? 'Copied' : 'Copy Link' }}
      </button>
    </div>
  `,
})
export class CopyUrlBoxComponent {
  readonly url = input.required<string>();
  protected readonly copied = signal(false);

  protected async copyToClipboard(): Promise<void> {
    await navigator.clipboard.writeText(this.url());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
