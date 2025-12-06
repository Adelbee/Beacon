import { Injectable, Logger } from '@nestjs/common';
import { IConnector } from '../base/connector.interface';
import { StripeConnector } from '../stripe/stripe.connector';
import { GoogleAnalyticsConnector } from '../google-analytics/google-analytics.connector';
import { SalesforceConnector } from '../salesforce/salesforce.connector';
import { RestConnector } from '../rest/rest.connector';

@Injectable()
export class ConnectorFactory {
  private logger = new Logger('ConnectorFactory');

  async createConnector(type: string): Promise<IConnector> {
    switch (type) {
      case 'stripe':
        return new StripeConnector();
      case 'google_analytics':
        return new GoogleAnalyticsConnector();
      case 'salesforce':
        return new SalesforceConnector();
      case 'rest':
        return new RestConnector();
      default:
        throw new Error(`Unknown connector type: ${type}`);
    }
  }
}
