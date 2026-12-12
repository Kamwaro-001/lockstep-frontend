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
        class="border-b border-jungle-700/70 bg-jungle-900/60 px-6 py-3.5 flex items-center justify-between"
      >
        <div class="flex items-center gap-3">
          <ng-icon name="lucideLink2" class="text-canopy-400 text-lg" />
          <span class="font-semibold tracking-wide text-sm">LOCKSTEP WALLET ENGINE</span>
          <span
            hlmBadge
            variant="outline"
            class="border-jungle-600 bg-jungle-850 text-mint-300 text-xs"
          >
            Slice 1 Auth · Device Cryptographic Binding
          </span>
        </div>
        <span
          hlmBadge
          variant="outline"
          class="border-jungle-600 bg-jungle-850 text-mint-300 text-xs gap-1.5"
        >
          <span class="h-2 w-2 rounded-full bg-canopy-400"></span>
          Device status: Ready
        </span>
      </header>

      <!-- Centered Login Card -->
      <main class="flex-1 flex items-center justify-center p-6">
        <div class="w-full max-w-md space-y-6">
          <div class="flex items-center gap-3.5">
            <div
              class="h-11 w-11 rounded-xl bg-jungle-850 border border-jungle-700 flex items-center justify-center text-canopy-400"
            >
              <ng-icon name="lucideLink2" class="text-xl" />
            </div>
            <div>
              <h1 class="text-2xl font-bold tracking-tight">Sign In to Lockstep</h1>
              <p class="text-sm text-mist-400">
                Authenticate & verify device-bound cryptographic session
              </p>
            </div>
          </div>

          <section hlmCard class="bg-jungle-900 border-jungle-700 p-6 space-y-5">
            <form (ngSubmit)="onSubmit()" class="space-y-4">
              <div hlmField>
                <label hlmLabel for="identifier" class="text-mist-100"
                  >Identifier (Email or &#64;handle)</label
                >
                <input
                  hlmInput
                  id="identifier"
                  name="identifier"
                  type="text"
                  required
                  placeholder="job@kamwaro.dev or @job.ledger"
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
                    [type]="showPassword() ? 'text' : 'password'"
                    required
                    [ngModel]="password()"
                    (ngModelChange)="password.set($event)"
                    class="bg-jungle-850 border-jungle-700 text-mist-100 pr-10"
                  />
                  <button
                    type="button"
                    (click)="showPassword.update((v) => !v)"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-mist-400 hover:text-mist-100"
                    aria-label="Toggle password visibility"
                  >
                    <ng-icon [name]="showPassword() ? 'lucideEyeOff' : 'lucideEye'" />
                  </button>
                </div>
              </div>

              <!-- Device Binding Status Panel -->
              <div class="rounded-lg border border-jungle-700 bg-jungle-850/90 p-3.5 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="uppercase tracking-wider text-mist-400 font-medium"
                    >Device Binding Status</span
                  >
                  <span
                    hlmBadge
                    class="bg-jungle-800 text-mint-300 border border-jungle-600 text-[11px]"
                  >
                    HMAC-SHA256 BINDING ACTIVE
                  </span>
                </div>
                <p class="text-xs text-mist-400">Device Key Fingerprint</p>
                <div
                  class="flex items-center justify-between rounded bg-jungle-950/90 border border-jungle-700 px-3 py-2 font-mono text-xs text-mist-100"
                >
                  <span>{{ cryptoService.fingerprint() }} (Locked to this machine)</span>
                  <ng-icon name="lucideShieldCheck" class="text-canopy-400 text-base" />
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
                class="w-full bg-canopy-500 hover:bg-canopy-400 text-mist-100 font-semibold h-10"
              >
                {{ loading() ? 'Authenticating...' : 'Authenticate & Bind Device' }}
              </button>
            </form>

            <div class="pt-2 text-center text-xs text-mist-400">
              Don't have an account?
              <a routerLink="/auth/register" class="text-mint-300 hover:underline font-medium">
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
