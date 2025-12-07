import { AuthConfig } from './connector.interface';

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export type StripeAuthConfig = AuthConfig & {
  apiKey: string;
};

export type OAuthRefreshTokenAuthConfig = AuthConfig & {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
};

export type SalesforceAuthConfig = OAuthRefreshTokenAuthConfig & {
  instanceUrl?: string;
};

export const isStripeAuthConfig = (
  authConfig: AuthConfig | undefined,
): authConfig is StripeAuthConfig => {
  if (!authConfig) {
    return false;
  }

  return isNonEmptyString(authConfig.apiKey);
};

export const isOAuthRefreshTokenAuthConfig = (
  authConfig: AuthConfig | undefined,
): authConfig is OAuthRefreshTokenAuthConfig => {
  if (!authConfig) {
    return false;
  }

  return (
    isNonEmptyString(authConfig.clientId) &&
    isNonEmptyString(authConfig.clientSecret) &&
    isNonEmptyString(authConfig.refreshToken)
  );
};
