# Contributing to Connector Framework

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/connector-framework.git`
3. Create a feature branch: `git checkout -b feature/your-feature`
4. Install dependencies: `npm install`

## Development Setup

```bash
# Start development services
docker-compose up -d

# Run in development mode
npm run start:dev

# Run tests
npm test

# Run tests with coverage
npm run test:cov

# Format code
npm run format

# Run linter
npm run lint
```

## Code Style

We follow these conventions:

- **Formatting**: Use Prettier (2-space indentation)
- **Linting**: ESLint with TypeScript support
- **TypeScript**: Strict mode enabled
- **Naming**: camelCase for variables/functions, PascalCase for classes/types

### Example: Creating a New Connector

1. Create connector class extending `BaseConnector`:

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { BaseConnector } from '../base/base-connector';
import { ConnectorConfig, NormalizedMetric } from '../base/connector.interface';

@Injectable()
export class MyConnector extends BaseConnector {
  private logger = new Logger('MyConnector');

  async init(config: ConnectorConfig): Promise<void> {
    await super.init(config);
    // Your initialization logic
  }

  getSupportedMetrics(): string[] {
    return ['metric1', 'metric2'];
  }

  async fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]> {
    return this.retryWithExponentialBackoff(async () => {
      // Your fetch logic
      return [];
    });
  }

  async validateConfig(
    config: ConnectorConfig,
  ): Promise<{ valid: boolean; errors?: string[] }> {
    const validation = await super.validateConfig(config);
    // Add specific validation
    return validation;
  }
}
```

2. Register in `ConnectorFactory`:

```typescript
async createConnector(type: string): Promise<IConnector> {
  switch (type) {
    case 'my_connector':
      return new MyConnector();
    // ...
  }
}
```

3. Add tests:

```typescript
describe('MyConnector', () => {
  it('should fetch metrics', async () => {
    // Test implementation
  });
});
```

## Testing

### Unit Tests

```bash
npm test
```

### Test Coverage

```bash
npm run test:cov
```

### Writing Tests

- Use Jest for unit tests
- Mock external API calls
- Test error handling and retries
- Test configuration validation

Example:

```typescript
import { MyConnector } from '../src/connectors/my/my.connector';

describe('MyConnector', () => {
  let connector: MyConnector;

  beforeEach(() => {
    connector = new MyConnector();
  });

  describe('fetchMetrics', () => {
    it('should fetch and normalize metrics', async () => {
      const config = {
        name: 'test',
        type: 'my_connector',
        authConfig: { /* ... */ },
        schemaMapping: { /* ... */ },
      };

      await connector.init(config);
      const metrics = await connector.fetchMetrics(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
      );

      expect(metrics).toBeDefined();
      expect(metrics.length).toBeGreaterThan(0);
    });
  });
});
```

## Commit Messages

Follow conventional commit format:

```
type(scope): subject

body

footer
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

Examples:
- `feat(stripe): add refund metrics`
- `fix(rest-connector): handle pagination correctly`
- `docs(readme): update installation steps`

## Pull Requests

1. Create a descriptive PR title
2. Include a clear description of changes
3. Reference related issues
4. Ensure tests pass: `npm test`
5. Ensure code is formatted: `npm run format`
6. Ensure no linting errors: `npm run lint`

## Documentation

- Update README.md for user-facing changes
- Add JSDoc comments for public APIs
- Document new configuration options
- Include examples for new features

## Performance Considerations

- Avoid blocking operations in request handlers
- Use pagination for large data sets
- Implement caching where appropriate
- Use connection pooling for databases
- Monitor query performance

## Security Considerations

- Never commit secrets or API keys
- Validate all user input
- Sanitize data before storing
- Use environment variables for sensitive config
- Implement rate limiting
- Add authentication/authorization as needed
- Keep dependencies updated

## Release Process

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Create release branch
4. Run full test suite
5. Create git tag
6. Build and push Docker image

## Need Help?

- Check existing issues and discussions
- Review documentation
- Create a new issue with clear description
- Join our community chat

## Code of Conduct

- Be respectful and inclusive
- Welcome diverse perspectives
- Focus on constructive feedback
- Report inappropriate behavior

Thank you for contributing! 🎉
