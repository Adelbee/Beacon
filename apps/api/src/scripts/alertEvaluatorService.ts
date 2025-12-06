import { createAlertEvaluator } from '../lib/alertEvaluator';
import { createLogger } from '../lib/logger';
import { sendNotification } from '../lib/notifications';

const logger = createLogger();

async function startEvaluatorService() {
  try {
    logger.info('Starting alert evaluator service...');

    const evaluator = await createAlertEvaluator();
    const evaluationInterval = parseInt(
      process.env.ALERT_EVALUATION_INTERVAL || '60',
      10
    );

    // Run alert evaluation every N seconds
    setInterval(async () => {
      try {
        logger.info('Running alert evaluations...');
        await evaluator.evaluateAllAlerts();
      } catch (error) {
        logger.error('Error during alert evaluation:', error);
      }
    }, evaluationInterval * 1000);

    // Process notifications for each channel type
    const channelTypes = ['EMAIL', 'SLACK', 'WEBHOOK'];

    for (const channelType of channelTypes) {
      (async () => {
        try {
          await evaluator.processNotificationQueue(channelType, async (payload) => {
            await sendNotification(channelType, payload.channelConfig, payload);
            logger.info(`Sent ${channelType} notification for event ${payload.eventId}`);
          });
        } catch (error) {
          logger.error(`Error processing ${channelType} notification queue:`, error);
        }
      })();
    }

    logger.info('Alert evaluator service started successfully');

    // Graceful shutdown
    const signals = ['SIGTERM', 'SIGINT'];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        logger.info(`Received ${signal}, shutting down gracefully`);
        process.exit(0);
      });
    });
  } catch (error) {
    logger.error('Failed to start alert evaluator service:', error);
    process.exit(1);
  }
}

startEvaluatorService();
