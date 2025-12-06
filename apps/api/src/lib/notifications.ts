export interface NotificationPayload {
  alertId: string;
  eventId: string;
  userId: string;
  alertName: string;
  channelType: string;
  channelConfig: any;
  metricValue: number;
  threshold: number;
  timestamp: string;
}

export interface EmailConfig {
  recipient: string;
  provider?: 'resend' | 'ses';
}

export interface SlackConfig {
  webhookUrl: string;
}

export interface WebhookConfig {
  url: string;
  headers?: Record<string, string>;
}

// Placeholder for email provider - implement with Resend or SES
export async function sendEmail(
  config: EmailConfig,
  payload: NotificationPayload
): Promise<void> {
  const subject = `Alert: ${payload.alertName}`;
  const body = formatEmailBody(payload);

  console.log(`[EMAIL] Sending to ${config.recipient}`);
  console.log(`[EMAIL] Subject: ${subject}`);
  console.log(`[EMAIL] Body:\n${body}`);

  // Placeholder - In production, integrate with Resend or SES
  // Example with Resend:
  // const resend = new Resend(process.env.RESEND_API_KEY);
  // await resend.emails.send({
  //   from: 'alerts@yourapp.com',
  //   to: config.recipient,
  //   subject,
  //   html: body,
  // });
}

// Slack webhook notification
export async function sendSlackNotification(
  config: SlackConfig,
  payload: NotificationPayload
): Promise<void> {
  const message = formatSlackMessage(payload);

  const response = await fetch(config.webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error(
      `Slack webhook failed: ${response.status} ${response.statusText}`
    );
  }
}

// Generic webhook notification
export async function sendWebhookNotification(
  config: WebhookConfig,
  payload: NotificationPayload
): Promise<void> {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.headers || {}),
    },
    body: JSON.stringify({
      alert: {
        id: payload.alertId,
        name: payload.alertName,
        metricValue: payload.metricValue,
        threshold: payload.threshold,
        timestamp: payload.timestamp,
      },
      event: {
        id: payload.eventId,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Webhook failed: ${response.status} ${response.statusText}`
    );
  }
}

function formatEmailBody(payload: NotificationPayload): string {
  return `
    <h2>Alert Triggered: ${payload.alertName}</h2>
    <p><strong>Alert ID:</strong> ${payload.alertId}</p>
    <p><strong>Metric Value:</strong> ${payload.metricValue}</p>
    <p><strong>Threshold:</strong> ${payload.threshold}</p>
    <p><strong>Time:</strong> ${payload.timestamp}</p>
    <p>Please log in to the dashboard to view more details and take action.</p>
  `;
}

function formatSlackMessage(payload: NotificationPayload): any {
  return {
    text: `Alert Triggered: ${payload.alertName}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `🚨 Alert: ${payload.alertName}`,
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Metric Value:*\n${payload.metricValue}`,
          },
          {
            type: 'mrkdwn',
            text: `*Threshold:*\n${payload.threshold}`,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Time:* ${payload.timestamp}`,
        },
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'View Alert',
            },
            url: `${process.env.APP_URL}/alerts/${payload.alertId}`,
          },
        ],
      },
    ],
  };
}

export async function sendNotification(
  channelType: string,
  config: any,
  payload: NotificationPayload
): Promise<void> {
  switch (channelType) {
    case 'EMAIL':
      await sendEmail(config, payload);
      break;
    case 'SLACK':
      await sendSlackNotification(config, payload);
      break;
    case 'WEBHOOK':
      await sendWebhookNotification(config, payload);
      break;
    default:
      throw new Error(`Unknown channel type: ${channelType}`);
  }
}
