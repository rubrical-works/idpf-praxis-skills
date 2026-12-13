# Contract Testing Domain Module

**Source:** `Domains/Contract-Testing/`
**Tools:** Pact, Pact Broker
**Approach:** Consumer-driven contract testing

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `tests/contract/consumer.spec.ts`, `tests/contract/provider.spec.ts`, `pact-config.json`, CI job `contract-consumer`, CI job `contract-provider`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
@pact-foundation/pact
@pact-foundation/pact-cli
wait-on
```

**Note:** The CI jobs' `pact-broker` command comes from `@pact-foundation/pact-cli` (https://github.com/pact-foundation/pact-cli). `@pact-foundation/pact-node` is deprecated, and `@pact-foundation/pact-core` ships no `pact-broker` command.

## Generated Artifacts

### Artifact 1: `tests/contract/consumer.spec.ts`

Consumer-side contract test that defines expected provider interactions and generates a Pact file.

```typescript
// tests/contract/consumer.spec.ts
import { PactV4, MatchersV3 } from '@pact-foundation/pact';
import path from 'path';

const { like, eachLike, string, integer } = MatchersV3;

const provider = new PactV4({
  consumer: '{{CONSUMER_NAME}}',
  provider: '{{PROVIDER_NAME}}',
  dir: path.resolve(process.cwd(), 'pacts'),
  logLevel: 'warn',
});

describe('{{PROVIDER_NAME}} Contract', () => {
  describe('GET /api/items', () => {
    it('returns a list of items', async () => {
      await provider
        .addInteraction()
        .given('items exist')
        .uponReceiving('a request for all items')
        .withRequest('GET', '/api/items')
        .willRespondWith(200, (builder) => {
          builder.headers({ 'Content-Type': 'application/json' });
          builder.jsonBody(
            eachLike({
              id: integer(1),
              name: string('Item A'),
              status: string('active'),
            })
          );
        })
        .executeTest(async (mockServer) => {
          const response = await fetch(`${mockServer.url}/api/items`);
          const body = await response.json();

          expect(response.status).toBe(200);
          expect(body).toHaveLength(1);
          expect(body[0]).toHaveProperty('id');
          expect(body[0]).toHaveProperty('name');
        });
    });
  });

  describe('GET /api/items/:id', () => {
    it('returns a single item', async () => {
      await provider
        .addInteraction()
        .given('item with id 1 exists')
        .uponReceiving('a request for item 1')
        .withRequest('GET', '/api/items/1')
        .willRespondWith(200, (builder) => {
          builder.headers({ 'Content-Type': 'application/json' });
          builder.jsonBody(
            like({
              id: integer(1),
              name: string('Item A'),
              status: string('active'),
              createdAt: string('2024-01-01T00:00:00Z'),
            })
          );
        })
        .executeTest(async (mockServer) => {
          const response = await fetch(`${mockServer.url}/api/items/1`);
          const body = await response.json();

          expect(response.status).toBe(200);
          expect(body.id).toBe(1);
        });
    });

    it('returns 404 for missing item', async () => {
      await provider
        .addInteraction()
        .given('item with id 999 does not exist')
        .uponReceiving('a request for non-existent item')
        .withRequest('GET', '/api/items/999')
        .willRespondWith(404, (builder) => {
          builder.headers({ 'Content-Type': 'application/json' });
          builder.jsonBody(
            like({
              error: string('Not Found'),
              message: string('Item not found'),
            })
          );
        })
        .executeTest(async (mockServer) => {
          const response = await fetch(`${mockServer.url}/api/items/999`);
          expect(response.status).toBe(404);
        });
    });
  });
});
```

### Artifact 2: `tests/contract/provider.spec.ts`

Provider-side verification test that fetches contracts from the broker and verifies the real provider satisfies them.

```typescript
// tests/contract/provider.spec.ts
import { Verifier } from '@pact-foundation/pact';
import path from 'path';

describe('Provider Verification', () => {
  const providerBaseUrl = process.env.PROVIDER_BASE_URL || 'http://localhost:{{PORT}}';
  const pactBrokerUrl = process.env.PACT_BROKER_URL;
  const pactBrokerToken = process.env.PACT_BROKER_TOKEN;

  it('validates contracts from broker', async () => {
    const verifierOptions: any = {
      provider: '{{PROVIDER_NAME}}',
      providerBaseUrl,
      providerVersion: process.env.PACT_PROVIDER_VERSION || '0.0.0',
      publishVerificationResult: process.env.CI === 'true',
      stateHandlers: {
        'items exist': async () => {
          // Seed test data: ensure items exist in the database or test fixture
          console.log('Setting up state: items exist');
        },
        'item with id 1 exists': async () => {
          // Seed test data: ensure item with id 1 exists
          console.log('Setting up state: item with id 1 exists');
        },
        'item with id 999 does not exist': async () => {
          // Ensure item 999 does not exist
          console.log('Setting up state: item 999 does not exist');
        },
      },
    };

    // Use broker if configured, otherwise use local pact files
    if (pactBrokerUrl) {
      verifierOptions.pactBrokerUrl = pactBrokerUrl;
      verifierOptions.pactBrokerToken = pactBrokerToken;
      verifierOptions.consumerVersionSelectors = [
        { mainBranch: true },
        { deployedOrReleased: true },
      ];
      verifierOptions.enablePending = true;
    } else {
      verifierOptions.pactUrls = [
        path.resolve(process.cwd(), 'pacts'),
      ];
    }

    const verifier = new Verifier(verifierOptions);
    await verifier.verifyProvider();
  });
});
```

### Artifact 3: `pact-config.json`

Centralized Pact configuration for both consumer and provider workflows.

```json
{
  "consumer": {
    "name": "{{CONSUMER_NAME}}",
    "pactDir": "./pacts",
    "logLevel": "warn"
  },
  "provider": {
    "name": "{{PROVIDER_NAME}}",
    "baseUrl": "http://localhost:{{PORT}}"
  },
  "broker": {
    "url": "${PACT_BROKER_URL}",
    "token": "${PACT_BROKER_TOKEN}"
  },
  "publishOptions": {
    "consumerVersion": "${GIT_SHA}",
    "branch": "${GIT_BRANCH}",
    "tags": []
  },
  "verifierOptions": {
    "enablePending": true,
    "consumerVersionSelectors": [
      { "mainBranch": true },
      { "deployedOrReleased": true }
    ]
  }
}
```

### CI Job: `contract-consumer`

```yaml
contract-consumer:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Run consumer contract tests
      run: npx jest tests/contract/consumer.spec.ts --forceExit

    - name: Publish pacts to broker
      if: github.ref == 'refs/heads/main'
      run: |
        npx pact-broker publish ./pacts \
          --broker-base-url=${{ secrets.PACT_BROKER_URL }} \
          --broker-token=${{ secrets.PACT_BROKER_TOKEN }} \
          --consumer-app-version=${{ github.sha }} \
          --branch=${{ github.ref_name }}

    - name: Can-I-Deploy check
      if: github.ref == 'refs/heads/main'
      run: |
        npx pact-broker can-i-deploy \
          --broker-base-url=${{ secrets.PACT_BROKER_URL }} \
          --broker-token=${{ secrets.PACT_BROKER_TOKEN }} \
          --pacticipant={{CONSUMER_NAME}} \
          --version=${{ github.sha }} \
          --to-environment=production
```

### CI Job: `contract-provider`

```yaml
contract-provider:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Build provider
      run: {{BUILD_CMD}}

    - name: Start provider
      run: {{START_CMD}} &

    - name: Wait for provider
      run: npx wait-on http://localhost:{{PORT}}/health --timeout 30000

    - name: Verify provider contracts
      run: npx jest tests/contract/provider.spec.ts --forceExit
      env:
        PACT_BROKER_URL: ${{ secrets.PACT_BROKER_URL }}
        PACT_BROKER_TOKEN: ${{ secrets.PACT_BROKER_TOKEN }}
        PACT_PROVIDER_VERSION: ${{ github.sha }}
        CI: true

    - name: Can-I-Deploy check
      if: github.ref == 'refs/heads/main'
      run: |
        npx pact-broker can-i-deploy \
          --broker-base-url=${{ secrets.PACT_BROKER_URL }} \
          --broker-token=${{ secrets.PACT_BROKER_TOKEN }} \
          --pacticipant={{PROVIDER_NAME}} \
          --version=${{ github.sha }} \
          --to-environment=production
```

## Manual Testing Areas

Check these by hand; the generated specs and jobs cannot:

- **Semantic correctness** -- Contracts check shape and types, not whether the provider's business logic returns the right data
- **Provider state realism** -- The generated state handlers only log; seeding data that matches production conditions is manual
- **Breaking change coordination** -- Agreeing a contract change across teams (Breaking Change Process below); Can-I-Deploy only reports the incompatibility

**Breaking Change Process (from framework):**

1. Consumer publishes new contract with breaking change
2. Provider verification fails
3. Teams coordinate on change
4. Provider implements change
5. Provider verification passes
6. Both services deploy
