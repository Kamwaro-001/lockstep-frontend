import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { LiveStreamService } from '@core/realtime/live-stream.service';
import { WalletAccount } from '@features/ledger/components/account-card/account-card.component';
import { LedgerApiService } from '@features/ledger/data-access/ledger-api.service';
import { CreateScheduleCardComponent } from '../../components/create-schedule-card/create-schedule-card.component';
import { LiveActivityFeedComponent } from '../../components/live-activity-feed/live-activity-feed.component';
import { SchedulesListComponent } from '../../components/schedules-list/schedules-list.component';
import { WebhookDeliveriesModalComponent } from '../../components/webhook-deliveries-modal/webhook-deliveries-modal.component';
import { WebhookManagerCardComponent } from '../../components/webhook-manager-card/webhook-manager-card.component';
import {
  AutomationApiService,
  CreateSchedulePayload,
  CreateWebhookPayload,
  ScheduledTransferRecord,
  WebhookDeliveryRecord,
  WebhookEndpointRecord,
} from '../../data-access/automation-api.service';

@Component({
  selector: 'app-automation-page',
  standalone: true,
  imports: [
    CreateScheduleCardComponent,
    SchedulesListComponent,
    WebhookManagerCardComponent,
    WebhookDeliveriesModalComponent,
    LiveActivityFeedComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-jungle-950 text-mist-100 flex flex-col">
      <!-- Workspace -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-4 pb-24 space-y-6 md:p-6 md:pb-6">
        @if (bannerError()) {
          <div
            class="rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-2.5 text-xs text-red-300 flex items-center justify-between"
          >
            <span>{{ bannerError() }}</span>
            <button type="button" (click)="bannerError.set(null)" class="underline ml-4">
              Dismiss
            </button>
          </div>
        }

        <!-- Live SSE Feed -->
        <app-live-activity-feed />

        <!-- Two-Column Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mt-6">
          <!-- <div class="lg:col-span-5 space-y-6"> -->
          <div class="lg:col-span-5">
            <app-create-schedule-card
              class="block"
              [accounts]="accounts()"
              [submitting]="creatingSchedule()"
              (submitted)="onCreateSchedule($event)"
            />

            <app-webhook-manager-card
              class="mt-6 block"
              [webhooks]="webhooks()"
              [latestSecret]="latestWebhookSecret()"
              [creating]="creatingWebhook()"
              [deletingId]="deletingWebhookId()"
              (created)="onCreateWebhook($event)"
              (deleteRequested)="onDeleteWebhook($event)"
              (inspectDeliveries)="onInspectDeliveries($event)"
              (dismissSecret)="latestWebhookSecret.set(null)"
            />
          </div>

          <div class="lg:col-span-7">
            <app-schedules-list
              [schedules]="schedules()"
              [loading]="loadingSchedules()"
              [cancelingId]="cancelingScheduleId()"
              (cancelRequested)="onCancelSchedule($event)"
            />
          </div>
        </div>
      </main>

      <!-- Webhook Deliveries Modal -->
      <app-webhook-deliveries-modal
        [(open)]="deliveriesModalOpen"
        [webhook]="inspectedWebhook()"
        [deliveries]="deliveries()"
        [loading]="loadingDeliveries()"
      />
    </div>
  `,
})
export class AutomationPage implements OnInit {
  private readonly ledgerApi = inject(LedgerApiService);
  private readonly automationApi = inject(AutomationApiService);
  private readonly liveStream = inject(LiveStreamService);

  readonly accounts = signal<WalletAccount[]>([]);
  readonly schedules = signal<ScheduledTransferRecord[]>([]);
  readonly webhooks = signal<WebhookEndpointRecord[]>([]);
  readonly deliveries = signal<WebhookDeliveryRecord[]>([]);

  readonly loadingSchedules = signal(false);
  readonly creatingSchedule = signal(false);
  readonly cancelingScheduleId = signal<string | null>(null);

  readonly creatingWebhook = signal(false);
  readonly deletingWebhookId = signal<string | null>(null);
  readonly latestWebhookSecret = signal<string | null>(null);

  readonly deliveriesModalOpen = signal(false);
  readonly inspectedWebhook = signal<WebhookEndpointRecord | null>(null);
  readonly loadingDeliveries = signal(false);

  readonly bannerError = signal<string | null>(null);

  ngOnInit(): void {
    this.liveStream.connect();
    this.loadAccounts();
    this.loadSchedules();
    this.loadWebhooks();
  }

  loadAccounts(): void {
    this.ledgerApi.getAccounts().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.accounts ?? []);
        this.accounts.set(list);
      },
      error: () => this.bannerError.set('Failed to load wallet accounts.'),
    });
  }

  loadSchedules(): void {
    this.loadingSchedules.set(true);
    this.automationApi.listSchedules().subscribe({
      next: (res) => {
        this.schedules.set(res.schedules ?? []);
        this.loadingSchedules.set(false);
      },
      error: (err) => {
        this.loadingSchedules.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to load scheduled transfers.'));
      },
    });
  }

  loadWebhooks(): void {
    this.automationApi.listWebhooks().subscribe({
      next: (res) => this.webhooks.set(res.webhooks ?? []),
      error: (err) => this.bannerError.set(this.extractError(err, 'Failed to load webhooks.')),
    });
  }

  onCreateSchedule(payload: CreateSchedulePayload): void {
    this.creatingSchedule.set(true);
    this.bannerError.set(null);

    this.automationApi.createSchedule(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingSchedule.set(false);
        this.schedules.update((list) => [created, ...list]);
        this.loadSchedules();
      },
      error: (err) => {
        this.creatingSchedule.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to create scheduled transfer.'));
      },
    });
  }

  onCancelSchedule(scheduleId: string): void {
    this.cancelingScheduleId.set(scheduleId);
    this.bannerError.set(null);

    this.automationApi.cancelSchedule(scheduleId).subscribe({
      next: () => {
        this.cancelingScheduleId.set(null);
        this.schedules.update((list) =>
          list.map((s) => (s.id === scheduleId ? { ...s, status: 'CANCELED' } : s)),
        );
        this.loadSchedules();
      },
      error: (err) => {
        this.cancelingScheduleId.set(null);
        this.bannerError.set(this.extractError(err, 'Could not cancel schedule.'));
      },
    });
  }

  onCreateWebhook(payload: CreateWebhookPayload): void {
    this.creatingWebhook.set(true);
    this.bannerError.set(null);

    this.automationApi.createWebhook(payload, crypto.randomUUID()).subscribe({
      next: (created) => {
        this.creatingWebhook.set(false);
        if (created.signing_secret) {
          this.latestWebhookSecret.set(created.signing_secret);
        }
        this.webhooks.update((list) => [created, ...list]);
        this.loadWebhooks();
      },
      error: (err) => {
        this.creatingWebhook.set(false);
        this.bannerError.set(this.extractError(err, 'Failed to register webhook.'));
      },
    });
  }

  onDeleteWebhook(webhookId: string): void {
    this.deletingWebhookId.set(webhookId);
    this.bannerError.set(null);

    this.automationApi.deleteWebhook(webhookId).subscribe({
      next: () => {
        this.deletingWebhookId.set(null);
        this.webhooks.update((list) => list.filter((w) => w.id !== webhookId));
        this.loadWebhooks();
      },
      error: (err) => {
        this.deletingWebhookId.set(null);
        this.bannerError.set(this.extractError(err, 'Could not delete webhook.'));
      },
    });
  }

  onInspectDeliveries(hook: WebhookEndpointRecord): void {
    this.inspectedWebhook.set(hook);
    this.deliveries.set([]);
    this.deliveriesModalOpen.set(true);
    this.loadingDeliveries.set(true);

    this.automationApi.listWebhookDeliveries(hook.id).subscribe({
      next: (res) => {
        this.deliveries.set(res.deliveries ?? []);
        this.loadingDeliveries.set(false);
      },
      error: () => {
        this.loadingDeliveries.set(false);
      },
    });
  }

  private extractError(err: unknown, fallback: string): string {
    const body = (err as { error?: { error?: string | { message?: string }; message?: string } })
      ?.error;
    if (!body) return fallback;
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (typeof body.message === 'string') return body.message;
    if (typeof body.error === 'string') return body.error;
    return fallback;
  }
}
