import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBot,
  lucideGauge,
  lucideHandCoins,
  lucideLink2,
  lucideLogOut,
  lucideMoreHorizontal,
  lucidePiggyBank,
  lucideShieldCheck,
  lucideX,
} from '@ng-icons/lucide';
import { filter, startWith } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthStore } from '@core/auth/auth.store';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';

const destinations = [
  { label: 'Ledger', path: '/wallet', icon: 'lucideLink2' },
  { label: 'Links', path: '/wallet/links', icon: 'lucideLink2' },
  { label: 'IOUs & Splits', path: '/wallet/lending', icon: 'lucideHandCoins' },
  { label: 'Budgets', path: '/wallet/budgets', icon: 'lucideGauge' },
  { label: 'Goals', path: '/wallet/goals', icon: 'lucidePiggyBank' },
  { label: 'Automation', path: '/wallet/automation', icon: 'lucideBot' },
] as const;

const mobileDestinations = [
  destinations[0],
  destinations[2],
  destinations[4],
  destinations[3],
] as const;

@Component({
  imports: [RouterOutlet, RouterLink, NgIcon],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideIcons({
      lucideBot,
      lucideGauge,
      lucideHandCoins,
      lucideLink2,
      lucideLogOut,
      lucideMoreHorizontal,
      lucidePiggyBank,
      lucideShieldCheck,
      lucideX,
    }),
  ],
  template: `
    @if (isWalletRoute()) {
      <header class="sticky top-0 z-30 hidden border-b border-jungle-700/70 bg-jungle-900/95 md:block">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-5 px-6 py-3">
          <a routerLink="/wallet" class="flex shrink-0 items-center gap-2 font-semibold tracking-wide">
            <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
            <span>LOCKSTEP</span>
          </a>
          <nav aria-label="Main navigation" class="flex items-center gap-1">
            @for (destination of destinations; track destination.path) {
              <a
                [routerLink]="destination.path"
                [attr.aria-current]="isActive(destination.path) ? 'page' : null"
                class="flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs font-medium text-mist-400 transition hover:bg-jungle-800 hover:text-mist-100"
                [class.bg-jungle-800]="isActive(destination.path)"
                [class.text-mint-300]="isActive(destination.path)"
              >
                <ng-icon [name]="destination.icon" />
                {{ destination.label }}
              </a>
            }
          </nav>
          <div class="flex shrink-0 items-center gap-3">
            @if (authStore.handle()) {
              <span class="font-mono text-xs text-mist-400">&#64;{{ authStore.handle() }}</span>
            }
            <span
              class="flex items-center gap-1.5 rounded-full border border-jungle-600 bg-jungle-850 px-2.5 py-1 font-mono text-[11px] text-mint-300"
              [attr.title]="'Device fingerprint: ' + cryptoService.fingerprint()"
            >
              <ng-icon name="lucideShieldCheck" class="text-canopy-400" />
              {{ cryptoService.fingerprint() }}
            </span>
            <button
              type="button"
              (click)="logout()"
              class="flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs text-mist-400 transition hover:bg-jungle-800 hover:text-mist-100"
            >
              <ng-icon name="lucideLogOut" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <header
        class="sticky top-0 z-30 flex items-center justify-between border-b border-jungle-700/70 bg-jungle-900/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:hidden"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <ng-icon name="lucideLink2" class="shrink-0 text-canopy-400" />
            <span class="font-semibold tracking-wide">LOCKSTEP</span>
          </div>
          <p class="truncate pl-6 text-xs text-mist-400">{{ currentTitle() }}</p>
        </div>
        <span
          class="flex max-w-[48%] shrink-0 items-center gap-1.5 rounded-full border border-jungle-600 bg-jungle-850 px-2 py-1 font-mono text-[10px] text-mint-300"
          [attr.title]="'Device fingerprint: ' + cryptoService.fingerprint()"
        >
          <ng-icon name="lucideShieldCheck" class="shrink-0 text-canopy-400" />
          <span class="truncate">{{ cryptoService.fingerprint() }}</span>
        </span>
      </header>
    }

    <router-outlet />

    @if (isWalletRoute()) {
      <nav
        aria-label="Mobile navigation"
        class="fixed inset-x-0 bottom-0 z-40 border-t border-jungle-700 bg-jungle-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div class="grid grid-cols-5">
          @for (destination of mobileDestinations; track destination.path) {
            <a
              [routerLink]="destination.path"
              [attr.aria-current]="isActive(destination.path) ? 'page' : null"
              class="relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition"
              [class.text-mint-300]="isActive(destination.path)"
              [class.bg-jungle-800/80]="isActive(destination.path)"
              [class.text-mist-400]="!isActive(destination.path)"
            >
              @if (isActive(destination.path)) {
                <span class="absolute inset-x-3 top-0 h-0.5 rounded-full bg-canopy-400"></span>
              }
              <ng-icon [name]="destination.icon" class="text-lg" />
              <span>{{ destination.label === 'IOUs & Splits' ? 'IOUs' : destination.label }}</span>
            </a>
          }
          <button
            type="button"
            (click)="moreOpen.set(true)"
            [attr.aria-expanded]="moreOpen()"
            aria-haspopup="dialog"
            class="relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition hover:text-mist-100"
            [class.text-mint-300]="isMoreActive() || moreOpen()"
            [class.bg-jungle-800/80]="isMoreActive()"
            [class.text-mist-400]="!isMoreActive() && !moreOpen()"
          >
            @if (isMoreActive()) {
              <span class="absolute inset-x-3 top-0 h-0.5 rounded-full bg-canopy-400"></span>
            }
            <ng-icon name="lucideMoreHorizontal" class="text-lg" />
            <span>More</span>
          </button>
        </div>
      </nav>
    }

    @if (moreOpen()) {
      <div class="fixed inset-0 z-50 md:hidden">
        <button
          type="button"
          aria-label="Close menu"
          class="absolute inset-0 bg-black/60"
          (click)="moreOpen.set(false)"
        ></button>
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-menu-title"
          class="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-jungle-700 bg-jungle-900 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-2xl"
        >
          <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-jungle-700"></div>
          <div class="mb-3 flex items-center justify-between">
            <h2 id="more-menu-title" class="font-semibold text-mist-100">More</h2>
            <button
              type="button"
              aria-label="Close menu"
              class="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-mist-400 hover:bg-jungle-800"
              (click)="moreOpen.set(false)"
            >
              <ng-icon name="lucideX" />
            </button>
          </div>
          <nav aria-label="More destinations" class="grid gap-1">
            <a
              routerLink="/wallet/links"
              [attr.aria-current]="isActive('/wallet/links') ? 'page' : null"
              (click)="moreOpen.set(false)"
              class="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm transition hover:bg-jungle-800"
              [class.bg-jungle-800]="isActive('/wallet/links')"
              [class.text-mint-300]="isActive('/wallet/links')"
              [class.font-medium]="isActive('/wallet/links')"
              [class.text-mist-100]="!isActive('/wallet/links')"
            >
              <ng-icon name="lucideLink2" class="text-canopy-400" />
              Payment Links
            </a>
            <a
              routerLink="/wallet/automation"
              [attr.aria-current]="isActive('/wallet/automation') ? 'page' : null"
              (click)="moreOpen.set(false)"
              class="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm transition hover:bg-jungle-800"
              [class.bg-jungle-800]="isActive('/wallet/automation')"
              [class.text-mint-300]="isActive('/wallet/automation')"
              [class.font-medium]="isActive('/wallet/automation')"
              [class.text-mist-100]="!isActive('/wallet/automation')"
            >
              <ng-icon name="lucideBot" class="text-canopy-400" />
              Automation &amp; SSE
            </a>
            <button
              type="button"
              (click)="logout()"
              class="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm text-red-300 hover:bg-jungle-800"
            >
              <ng-icon name="lucideLogOut" />
              Sign Out
            </button>
          </nav>
        </section>
      </div>
    }
  `,
})
export class App {
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cryptoService = inject(DeviceCryptoService);
  protected readonly destinations = destinations;
  protected readonly mobileDestinations = mobileDestinations;
  protected readonly moreOpen = signal(false);
  protected readonly currentUrl = signal(this.router.url);
  protected readonly isWalletRoute = signal(this.router.url.startsWith('/wallet'));
  protected readonly currentTitle = signal(this.titleForUrl(this.router.url));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        startWith(null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        const url = event instanceof NavigationEnd ? event.urlAfterRedirects : this.router.url;
        this.currentUrl.set(url);
        this.isWalletRoute.set(url.startsWith('/wallet'));
        this.currentTitle.set(this.titleForUrl(url));
        this.moreOpen.set(false);
      });
  }

  protected isActive(path: string): boolean {
    const cleanUrl = this.currentUrl().split(/[?#]/)[0];
    return path === '/wallet' ? cleanUrl === path || cleanUrl === '/wallet/' : cleanUrl.startsWith(path);
  }

  protected isMoreActive(): boolean {
    return this.isActive('/wallet/links') || this.isActive('/wallet/automation');
  }

  protected logout(): void {
    this.moreOpen.set(false);
    this.authStore.clearSession();
    void this.router.navigateByUrl('/auth/login');
  }

  private titleForUrl(url: string): string {
    if (url.startsWith('/wallet/links')) return 'Payment Links';
    if (url.startsWith('/wallet/lending')) return 'IOUs & Splits';
    if (url.startsWith('/wallet/budgets')) return 'Budgets';
    if (url.startsWith('/wallet/goals')) return 'Goals';
    if (url.startsWith('/wallet/automation')) return 'Automation & SSE';
    return 'Ledger';
  }
}
