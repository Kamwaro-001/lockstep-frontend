import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff, lucideKeyRound, lucideLink2 } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';
import { AuthApiService } from '../../data-access/auth-api.service';

@Component({
  selector: 'app-register-page',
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
  providers: [provideIcons({ lucideLink2, lucideKeyRound, lucideEye, lucideEyeOff })],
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
              Slice 1 Auth · Provision MAIN Wallet
            </span>
          </div>
          <p class="truncate pl-6 text-xs text-mist-400 md:hidden">Create Wallet</p>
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

      <!-- Centered Registration Card -->
      <main
        class="flex flex-1 items-center justify-center p-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:p-6"
      >
        <div class="w-full max-w-xl space-y-5 sm:space-y-6">
          <div class="flex items-center gap-3.5">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-jungle-700 bg-jungle-850 text-canopy-400"
            >
              <ng-icon name="lucideLink2" class="text-xl" />
            </div>
            <div class="min-w-0">
              <h1 class="text-xl font-bold tracking-tight sm:text-2xl">
                Create Wallet &amp; Bind Device
              </h1>
              <p class="text-xs text-mist-400 sm:text-sm">
                Secure this device &amp; set up your primary wallet
              </p>
            </div>
          </div>

          <section hlmCard class="bg-jungle-900 border-jungle-700 p-4 sm:p-6 space-y-5">
            <form (ngSubmit)="onSubmit()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div hlmField>
                  <label hlmLabel for="email" class="text-mist-100">Email Address</label>
                  <input
                    hlmInput
                    id="email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    required
                    placeholder="user@lockstep.com"
                    [ngModel]="email()"
                    (ngModelChange)="email.set($event)"
                    class="bg-jungle-850 border-jungle-700 text-mist-100"
                  />
                </div>

                <div hlmField>
                  <label hlmLabel for="handle" class="text-mist-100">Choose &#64;Handle</label>
                  <input
                    hlmInput
                    id="handle"
                    name="handle"
                    type="text"
                    autocomplete="username"
                    required
                    placeholder="john.ledger"
                    [ngModel]="handle()"
                    (ngModelChange)="handle.set($event)"
                    class="bg-jungle-850 border-jungle-700 text-mist-100"
                  />
                </div>

                <div hlmField>
                  <label hlmLabel class="text-mist-100">Default Currency</label>
                  <div
                    class="grid grid-cols-2 rounded-md border border-jungle-700 bg-jungle-850 p-1"
                  >
                    <button
                      type="button"
                      (click)="currency.set('KES')"
                      [class]="
                        currency() === 'KES'
                          ? 'rounded bg-canopy-500 text-mist-100 font-semibold py-2 sm:py-1.5 text-xs transition'
                          : 'rounded text-mist-400 hover:text-mist-100 py-2 sm:py-1.5 text-xs transition'
                      "
                    >
                      KES
                    </button>
                    <button
                      type="button"
                      (click)="currency.set('USD')"
                      [class]="
                        currency() === 'USD'
                          ? 'rounded bg-canopy-500 text-mist-100 font-semibold py-2 sm:py-1.5 text-xs transition'
                          : 'rounded text-mist-400 hover:text-mist-100 py-2 sm:py-1.5 text-xs transition'
                      "
                    >
                      USD
                    </button>
                  </div>
                </div>

                <div hlmField>
                  <label hlmLabel for="reg-password" class="text-mist-100">Password</label>
                  <div class="relative">
                    <input
                      hlmInput
                      id="reg-password"
                      name="password"
                      autocomplete="new-password"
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

                <div hlmField>
                  <label hlmLabel for="pin" class="text-mist-100">4–6 Digit Transaction PIN</label>
                  <input
                    hlmInput
                    id="pin"
                    name="pin"
                    type="password"
                    inputmode="numeric"
                    pattern="[0-9]{4,6}"
                    maxlength="6"
                    required
                    placeholder="••••"
                    [ngModel]="pin()"
                    (ngModelChange)="pin.set($event)"
                    class="bg-jungle-850 border-jungle-700 text-mist-100 font-mono tracking-widest"
                  />
                  <span class="text-[11px] text-mist-400">Required for transfers &amp; reversals</span>
                </div>
              </div>

              <!-- Web Crypto Public Key Preview -->
              <div
                class="rounded-lg border border-dashed border-jungle-600 bg-jungle-850/70 p-3.5 space-y-2"
              >
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="uppercase tracking-wider text-mist-400 font-medium"
                    >Device Security Key</span
                  >
                  <span
                    hlmBadge
                    class="bg-jungle-800 text-mint-300 border border-jungle-600 text-[10px] sm:text-[11px]"
                  >
                    AUTO-GENERATED ON CLIENT
                  </span>
                </div>
                <div
                  class="rounded bg-jungle-950 border border-jungle-700 px-3 py-2 font-mono text-xs text-mist-100 truncate"
                >
                  HMAC-SHA256 // {{ deviceKeyPreview() }}
                </div>
                <p class="text-[11px] text-canopy-400">Keys generated locally in browser</p>
              </div>

              <label
                class="flex min-h-10 items-center gap-2.5 text-xs text-mist-300 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  [ngModel]="acknowledged()"
                  (ngModelChange)="acknowledged.set($event)"
                  name="acknowledged"
                  class="h-4 w-4 shrink-0 rounded border-jungle-600 bg-jungle-850 text-canopy-500 focus:ring-canopy-400"
                />
                I acknowledge private keys stay on this device
              </label>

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
                [disabled]="loading() || !acknowledged()"
                class="w-full bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold h-11 sm:h-10 gap-2"
              >
                <ng-icon name="lucideKeyRound" />
                {{ loading() ? 'Provisioning Wallet...' : 'Provision MAIN Wallet' }}
              </button>
            </form>

            <div class="pt-1 text-center text-xs text-mist-400">
              Already have an account?
              <a
                routerLink="/auth/login"
                class="inline-flex items-center py-1 text-mint-300 hover:underline font-medium"
              >
                Sign in
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  `,
})
export class RegisterPage implements OnInit {
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly cryptoService = inject(DeviceCryptoService);

  readonly email = signal('');
  readonly handle = signal('');
  readonly currency = signal<'KES' | 'USD'>('KES');
  readonly password = signal('');
  readonly pin = signal('');
  readonly showPassword = signal(false);
  readonly acknowledged = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly deviceKeyPreview = signal('Generating...');

  async ngOnInit(): Promise<void> {
    try {
      const key = await this.cryptoService.getDeviceKey();
      this.deviceKeyPreview.set(`${key.slice(0, 14)}..${key.slice(-8)}`);
    } catch {
      this.errorMessage.set('Unable to generate device credentials in this browser.');
    }
  }

  async onSubmit(): Promise<void> {
    if (!this.acknowledged() || this.pin().length < 4) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      this.authApi
        .register({
          handle: this.handle().trim().replace(/^@/, ''),
          email: this.email().trim(),
          password: this.password(),
          pin: this.pin(),
          currency: this.currency(),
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
              err?.error?.message ?? err?.error?.detail ?? 'Registration failed. Verify inputs.',
            );
          },
        });
    } catch {
      this.loading.set(false);
      this.errorMessage.set('Could not prepare device credentials. Please try again.');
    }
  }
}
