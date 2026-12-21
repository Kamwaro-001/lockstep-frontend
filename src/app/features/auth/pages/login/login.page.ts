import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff, lucideLink2, lucideShieldCheck } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';
import { AuthApiService } from '../../data-access/auth-api.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmCardImports,
    HlmBadgeImports,
    HlmFieldImports,
  ],
  providers: [provideIcons({ lucideLink2, lucideShieldCheck, lucideEye, lucideEyeOff })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Top Bar -->
      <header
        class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-jungle-700/70 bg-jungle-900/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:bg-jungle-900/60 md:px-6 md:py-3.5"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2 md:gap-3">
            <ng-icon name="lucideLink2" class="shrink-0 text-canopy-400 text-lg" />
            <span class="font-semibold tracking-wide md:hidden">LOCKSTEP</span>
            <span class="hidden font-semibold tracking-wide text-sm md:inline">
              LOCKSTEP WALLET ENGINE
            </span>
            <span
              hlmBadge
              variant="outline"
              class="hidden border-jungle-600 bg-jungle-850 text-mint-300 text-xs md:inline-flex"
            >
              Slice 1 Auth · Device Cryptographic Binding
            </span>
          </div>
          <p class="truncate pl-6 text-xs text-mist-400 md:hidden">Sign In</p>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="shrink-0 gap-1.5 border-jungle-600 bg-jungle-850 px-2 py-1 text-[10px] text-mint-300 md:px-2.5 md:text-xs"
        >
          <span class="h-2 w-2 shrink-0 rounded-full bg-canopy-400"></span>
          <span class="md:hidden">Ready</span>
          <span class="hidden md:inline">Device status: Ready</span>
        </span>
      </header>

      <!-- Centered Login Card -->
      <main
        class="flex flex-1 items-center justify-center p-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:p-6"
      >
        <div class="w-full max-w-md space-y-5 sm:space-y-6">
          <div class="flex items-center gap-3.5">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-jungle-700 bg-jungle-850 text-canopy-400"
            >
              <ng-icon name="lucideLink2" class="text-xl" />
            </div>
            <div class="min-w-0">
              <h1 class="text-xl font-bold tracking-tight sm:text-2xl">Sign In to Lockstep</h1>
              <p class="text-xs text-mist-400 sm:text-sm">
                Sign in and protect your wallet on this browser
              </p>
            </div>
          </div>

          <section hlmCard class="bg-jungle-900 border-jungle-700 p-4 sm:p-6 space-y-5">
            <form (ngSubmit)="onSubmit()" class="space-y-4">
              <div hlmField>
                <label hlmLabel for="identifier" class="text-mist-100"
                  >Identifier (Email or handle)</label
                >
                <input
                  hlmInput
                  id="identifier"
                  name="identifier"
                  type="text"
                  autocomplete="username"
                  required
                  placeholder="user@lockstep.com or user.ledger"
                  [ngModel]="identifier()"
                  (ngModelChange)="identifier.set($event)"
                  class="bg-jungle-850 border-jungle-700 text-mist-100 placeholder:text-mist-600"
                />
              </div>

              <div hlmField>
                <label hlmLabel for="password" class="text-mist-100">Password</label>
                <div class="relative">
                  <input
                    hlmInput
                    id="password"
                    name="password"
                    autocomplete="current-password"
                    [type]="showPassword() ? 'text' : 'password'"
                    required
                    [ngModel]="password()"
                    (ngModelChange)="password.set($event)"
                    class="bg-jungle-850 border-jungle-700 text-mist-100 pr-11"
                  />
                  <button
                    type="button"
                    (click)="showPassword.update((v) => !v)"
                    class="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-mist-400 hover:text-mist-100"
                    aria-label="Toggle password visibility"
                  >
                    <ng-icon [name]="showPassword() ? 'lucideEyeOff' : 'lucideEye'" />
                  </button>
                </div>
              </div>

              <!-- Device Binding Status Panel -->
              <div class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-3.5 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="uppercase tracking-wider text-mist-400 font-medium"
                    >Device Binding Status</span
                  >
                  <span
                    hlmBadge
                    class="bg-jungle-800 text-mint-300 border border-jungle-600 text-[10px] sm:text-[11px]"
                  >
                    HMAC-SHA256 BINDING ACTIVE
                  </span>
                </div>
                <p class="text-xs text-mist-400">Device Key Fingerprint</p>
                <div
                  class="flex items-center justify-between gap-2 rounded bg-jungle-950/90 border border-jungle-700 px-3 py-2 font-mono text-xs text-mist-100"
                >
                  <span class="min-w-0 truncate">
                    {{ cryptoService.fingerprint() }} (Locked to this machine)
                  </span>
                  <ng-icon name="lucideShieldCheck" class="shrink-0 text-canopy-400 text-base" />
                </div>
              </div>

              @if (errorMessage()) {
                <p
                  class="text-xs text-red-400 bg-red-950/40 border border-red-800/60 rounded-md px-3 py-2"
                >
                  {{ errorMessage() }}
                </p>
              }

              <button
                hlmBtn
                type="submit"
                [disabled]="loading()"
                class="w-full bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold h-11 sm:h-10 cursor-pointer"
              >
                {{ loading() ? 'Verifying...' : 'Verify & Sign In' }}
              </button>
            </form>

            <div class="pt-1 text-center text-xs text-mist-400">
              Don't have an account?
              <a
                routerLink="/auth/register"
                class="inline-flex items-center py-1 text-mint-300 hover:underline font-medium"
              >
                Create a wallet
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  `,
})
export class LoginPage {
  private readonly authApi = inject(AuthApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly cryptoService = inject(DeviceCryptoService);

  readonly identifier = signal('');
  readonly password = signal('');
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    if (this.route.snapshot.queryParamMap.get('reason') === 'session-expired') {
      this.errorMessage.set('Your session expired. Please sign in again.');
    }
  }

  async onSubmit(): Promise<void> {
    if (!this.identifier() || !this.password()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      this.authApi
        .login({
          identifier: this.identifier().trim(),
          password: this.password(),
          device_fp: await this.cryptoService.getDeviceFingerprint(),
          device_key: await this.cryptoService.getDeviceKey(),
          device_name: this.cryptoService.deviceName(),
        })
        .subscribe({
          next: () => {
            this.loading.set(false);
            void this.router.navigate(['/wallet']);
          },
          error: (err) => {
            this.loading.set(false);
            this.errorMessage.set(
              err?.error?.message ?? err?.error?.detail ?? 'Authentication failed. Check credentials.',
            );
          },
        });
    } catch {
      this.loading.set(false);
      this.errorMessage.set('Could not prepare device credentials. Please try again.');
    }
  }
}
