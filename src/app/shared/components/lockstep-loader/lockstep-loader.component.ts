import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-lockstep-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [class]="
        fullscreen()
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-jungle-950/85 backdrop-blur-xs gap-3'
          : 'inline-flex flex-col items-center justify-center gap-2.5'
      "
      role="status"
      [attr.aria-label]="label() || 'Loading'"
    >
      <svg
        [attr.width]="size()"
        [attr.height]="size()"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="lockstep-svg overflow-visible"
      >
        <defs>
          <!-- Emerald Canopy Gradient -->
          <linearGradient
            id="ls-emerald"
            x1="20"
            y1="15"
            x2="100"
            y2="105"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stop-color="#6EE7B7" />
            <stop offset="50%" stop-color="#22C55E" />
            <stop offset="100%" stop-color="#0D6E4E" />
          </linearGradient>

          <!-- Warm Gold Bevel Highlight -->
          <linearGradient
            id="ls-gold"
            x1="25"
            y1="20"
            x2="95"
            y2="100"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stop-color="#FDE68A" />
            <stop offset="55%" stop-color="#D4AF37" />
            <stop offset="100%" stop-color="#926F1B" />
          </linearGradient>

          <!-- Ambient Glow Filter -->
          <filter id="ls-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- Subtle Isometric Ambient Aura -->
        <circle cx="60" cy="60" r="42" fill="#10B981" opacity="0.08" class="ls-aura" />

        <!-- Isometric Projection Group (Matches the tilted diamond-square geometry) -->
        <g transform="translate(60 60) rotate(-32) skewX(18) scale(0.88) translate(-60 -60)">
          <!-- ============================================================ -->
          <!-- UPPER-LEFT LINK (BASE + GOLD INNER BEVEL + ANIMATED PULSE)   -->
          <!-- ============================================================ -->
          <g class="ls-link-a">
            <!-- Gold inner depth edge -->
            <path
              d="M 27 44 V 28 Q 27 23 32 23 H 68 Q 73 23 73 28 V 52"
              stroke="url(#ls-gold)"
              stroke-width="11"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.55"
              transform="translate(2.5, 2.5)"
            />
            <path
              d="M 62 73 H 32 Q 27 73 27 68 V 54"
              stroke="url(#ls-gold)"
              stroke-width="11"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.55"
              transform="translate(2.5, 2.5)"
            />

            <!-- Base track (Upper-Left Link) -->
            <path
              d="M 25 43 V 27 Q 25 22 30 22 H 67 Q 72 22 72 27 V 51"
              stroke="#123C2D"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M 61 72 H 30 Q 25 72 25 67 V 53"
              stroke="#123C2D"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Active emerald stroke (Upper-Left Link) -->
            <path
              d="M 25 43 V 27 Q 25 22 30 22 H 67 Q 72 22 72 27 V 51"
              stroke="url(#ls-emerald)"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              filter="url(#ls-glow)"
              class="ls-stroke-a1"
            />
            <path
              d="M 61 72 H 30 Q 25 72 25 67 V 53"
              stroke="url(#ls-emerald)"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              filter="url(#ls-glow)"
              class="ls-stroke-a2"
            />
          </g>

          <!-- ============================================================ -->
          <!-- LOWER-RIGHT LINK (INTERLOCKED OVER/UNDER + LOCKSTEP PULSE)   -->
          <!-- ============================================================ -->
          <g class="ls-link-b">
            <!-- Gold inner depth edge -->
            <path
              d="M 59 49 H 90 Q 95 49 95 54 V 68"
              stroke="url(#ls-gold)"
              stroke-width="11"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.6"
              transform="translate(2.5, 2.5)"
            />
            <path
              d="M 95 78 V 94 Q 95 99 90 99 H 53 Q 48 99 48 94 V 70"
              stroke="url(#ls-gold)"
              stroke-width="11"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.6"
              transform="translate(2.5, 2.5)"
            />

            <!-- Base track (Lower-Right Link) -->
            <path
              d="M 58 48 H 89 Q 94 48 94 53 V 67"
              stroke="#123C2D"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M 94 77 V 93 Q 94 98 89 98 H 52 Q 47 98 47 93 V 69"
              stroke="#123C2D"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Active emerald stroke (Lower-Right Link) -->
            <path
              d="M 58 48 H 89 Q 94 48 94 53 V 67"
              stroke="url(#ls-emerald)"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              filter="url(#ls-glow)"
              class="ls-stroke-b1"
            />
            <path
              d="M 94 77 V 93 Q 94 98 89 98 H 52 Q 47 98 47 93 V 69"
              stroke="url(#ls-emerald)"
              stroke-width="10.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              filter="url(#ls-glow)"
              class="ls-stroke-b2"
            />
          </g>
        </g>
      </svg>

      @if (label()) {
        <span class="font-mono text-xs tracking-wider text-mint-300 animate-pulse">
          {{ label() }}
        </span>
      }
    </div>
  `,
  styles: `
    .ls-aura {
      transform-origin: 60px 60px;
      animation: ls-breathe 2.2s ease-in-out infinite;
    }

    .ls-link-a {
      animation: ls-shift-a 2.2s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .ls-link-b {
      animation: ls-shift-b 2.2s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .ls-stroke-a1,
    .ls-stroke-b2 {
      stroke-dasharray: 120;
      stroke-dashoffset: 120;
      animation: ls-trace-long 2.2s cubic-bezier(0.65, 0, 0.35, 1) infinite;
    }

    .ls-stroke-a2,
    .ls-stroke-b1 {
      stroke-dasharray: 65;
      stroke-dashoffset: 65;
      animation: ls-trace-short 2.2s cubic-bezier(0.65, 0, 0.35, 1) infinite;
    }

    .ls-stroke-b1,
    .ls-stroke-b2 {
      animation-delay: 0.28s;
    }

    @keyframes ls-trace-long {
      0% {
        stroke-dashoffset: 120;
        opacity: 0.35;
      }
      45% {
        stroke-dashoffset: 0;
        opacity: 1;
      }
      80% {
        stroke-dashoffset: 0;
        opacity: 1;
      }
      100% {
        stroke-dashoffset: -120;
        opacity: 0.35;
      }
    }

    @keyframes ls-trace-short {
      0% {
        stroke-dashoffset: 65;
        opacity: 0.35;
      }
      45% {
        stroke-dashoffset: 0;
        opacity: 1;
      }
      80% {
        stroke-dashoffset: 0;
        opacity: 1;
      }
      100% {
        stroke-dashoffset: -65;
        opacity: 0.35;
      }
    }

    @keyframes ls-shift-a {
      0%,
      100% {
        transform: translate(0, 0);
      }
      50% {
        transform: translate(-1.5px, -1.5px);
      }
    }

    @keyframes ls-shift-b {
      0%,
      100% {
        transform: translate(0, 0);
      }
      50% {
        transform: translate(1.5px, 1.5px);
      }
    }

    @keyframes ls-breathe {
      0%,
      100% {
        transform: scale(0.92);
        opacity: 0.06;
      }
      50% {
        transform: scale(1.08);
        opacity: 0.16;
      }
    }
  `,
})
export class LockstepLoaderComponent {
  readonly size = input<number>(56);
  readonly label = input<string | null>(null);
  readonly fullscreen = input<boolean>(false);
}
