# QA Automation Domain Module

**Source:** `Domains/QA-Automation/`
**Tools:** Playwright
**Pattern:** Page Object Model (POM)

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `tests/e2e/pages/BasePage.ts`, `tests/e2e/pages/LoginPage.ts`, `tests/e2e/pages/HomePage.ts`, `tests/e2e/fixtures/test-data.ts`, `tests/e2e/fixtures/auth.fixture.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/regression.spec.ts`, `playwright.config.ts` (updates), CI job `smoke`, CI job `regression`, CI job `nightly`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
@playwright/test
playwright
```

## Generated Artifacts

### Artifact 1: `tests/e2e/pages/BasePage.ts`

Base page object shared by all page objects. It waits on nothing itself: Locators auto-wait, and specs assert with web-first `expect` matchers, so it needs no load-state wait.

```typescript
// tests/e2e/pages/BasePage.ts
import { Page } from '@playwright/test';

export abstract class BasePage {
  /** The route this page lives at */
  abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** Navigate to the page; assertions on its Locators wait for it to render */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }
}
```

### Artifact 2: `tests/e2e/pages/LoginPage.ts`

Example page object exposing `data-testid` Locators and meaningful action methods.

```typescript
// tests/e2e/pages/LoginPage.ts
import { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  readonly path = '/login';

  // Locators — specs assert on them with web-first matchers
  readonly emailInput: Locator = this.page.getByTestId('email');
  readonly passwordInput: Locator = this.page.getByTestId('password');
  readonly submitButton: Locator = this.page.getByTestId('login-submit');
  readonly errorMessage: Locator = this.page.getByTestId('error-message');
  readonly forgotPasswordLink: Locator = this.page.getByTestId('forgot-password');

  // Actions — meaningful names
  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async clickForgotPassword(): Promise<void> {
    await this.forgotPasswordLink.click();
  }
}
```

### Artifact 3: `tests/e2e/pages/HomePage.ts`

Home page object generated from discovered routes.

```typescript
// tests/e2e/pages/HomePage.ts
import { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly path = '/';

  readonly heading: Locator = this.page.getByTestId('page-heading');
  readonly navigation: Locator = this.page.getByTestId('main-nav');
}
```

### Artifact 4: `tests/e2e/fixtures/test-data.ts`

Shared test data fixtures for authentication and common scenarios.

```typescript
// tests/e2e/fixtures/test-data.ts
export const testUsers = {
  standard: {
    email: 'test@example.com',
    password: 'TestPassword123!',
    name: 'Test User',
  },
  admin: {
    email: 'admin@example.com',
    password: 'AdminPassword123!',
    name: 'Admin User',
  },
  invalid: {
    email: 'invalid@example.com',
    password: 'wrong-password',
    name: 'Invalid User',
  },
};

export const routes = {
  home: '/',
  login: '/login',
  dashboard: '/dashboard',
  // {{DISCOVERED_ROUTES}}
};
```

### Artifact 5: `tests/e2e/fixtures/auth.fixture.ts`

Playwright fixture for authenticated test contexts.

```typescript
// tests/e2e/fixtures/auth.fixture.ts
import { test as base, expect, Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { testUsers } from './test-data';

type AuthFixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.standard.email, testUsers.standard.password);
    // Verify login succeeded
    await expect(page).not.toHaveURL(/\/login/);
    await use(page);
  },
});

export { expect };
```

### Artifact 6: `tests/e2e/smoke.spec.ts`

Critical path smoke tests executed after every deployment.

```typescript
// tests/e2e/smoke.spec.ts
import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { testUsers } from './fixtures/test-data';

test.describe('Smoke Tests', () => {
  test.describe.configure({ mode: 'serial' });

  test('homepage loads successfully', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/.+/);
  });

  test('login page loads successfully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.submitButton).toBeVisible();
  });

  test('user can log in with valid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.standard.email, testUsers.standard.password);

    await expect(page).not.toHaveURL(/\/login/);
  });

  test('invalid credentials show error', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUsers.invalid.email, testUsers.invalid.password);

    await expect(loginPage.errorMessage).toBeVisible();
  });
});
```

### Artifact 7: `tests/e2e/regression.spec.ts`

Full feature coverage regression spec template.

```typescript
// tests/e2e/regression.spec.ts
import { test, expect } from './fixtures/auth.fixture';
import { HomePage } from './pages/HomePage';

test.describe('Regression Tests', () => {
  test('authenticated user sees navigation', async ({ authenticatedPage }) => {
    const homePage = new HomePage(authenticatedPage);
    await homePage.goto();

    await expect(homePage.navigation).toBeVisible();
  });

  test('page heading is present', async ({ authenticatedPage }) => {
    const homePage = new HomePage(authenticatedPage);
    await homePage.goto();

    await expect(homePage.heading).not.toBeEmpty();
  });

  // Add regression tests for each discovered route
  // {{DISCOVERED_ROUTE_TESTS}}
});
```

### Artifact 8: `playwright.config.ts` (updates)

Playwright configuration for smoke, regression, and nightly tiers. When the project already has a `playwright.config.ts` (or `.js`), merge only its `projects` entries (SKILL.md Step 3, Extend Rather Than Overwrite), with two exceptions. First, the `smoke`, `regression` and `nightly` jobs start no server, so when the file has no `webServer`, or one disabled in CI (for example `webServer: process.env.CI ? undefined : …`), add the `webServer` block below to the rule 2 planned diff. A `webServer` that already serves in CI stays as it is, and a skipped one is reported in SKILL.md Step 4. Second, the page objects navigate relative paths (`BasePage.goto()` above), so they reach only the server `use.baseURL` names: when the file has no `use.baseURL`, or one whose port differs from the port the CI `webServer` serves (`{{PORT}}` for the block below, else the existing `webServer`'s own port; a port the file does not state counts as differing), add the `baseURL` line below, its CI branch on that port, to the same planned diff. A matching `baseURL` stays as it is, every other `use` key stays as the project set it, and a skipped `baseURL` change is reported in SKILL.md Step 4. Write the whole file only when none exists.

```typescript
// playwright.config.ts — written whole only when the project has none
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    baseURL: process.env.BASE_URL || (process.env.CI ? 'http://localhost:{{PORT}}' : 'http://localhost:{{DEV_PORT}}'),
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'smoke',
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'regression',
      testMatch: /regression\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // CI serves the built app; locally the dev server. An already running server
  // (a CI job that started one) is reused rather than started twice.
  webServer: {
    command: process.env.CI ? '{{START_CMD}}' : '{{DEV_CMD}}',
    url: process.env.CI ? 'http://localhost:{{PORT}}' : 'http://localhost:{{DEV_PORT}}',
    reuseExistingServer: true,
  },
});
```

### CI Job: `smoke`

```yaml
smoke:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Install Playwright browsers
      run: npx playwright install chromium --with-deps

    - name: Build application
      run: {{BUILD_CMD}}

    - name: Run smoke tests
      run: npx playwright test --project=smoke
      env:
        BASE_URL: ${{ env.DEPLOY_URL || 'http://localhost:{{PORT}}' }}

    - name: Upload smoke report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: smoke-report
        path: playwright-report/
```

### CI Job: `regression`

```yaml
regression:
  runs-on: ubuntu-latest
  strategy:
    matrix:
      browser: [chromium, firefox, webkit]
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Install Playwright browsers
      run: npx playwright install --with-deps ${{ matrix.browser }}

    - name: Build application
      run: {{BUILD_CMD}}

    - name: Run regression tests
      run: npx playwright test --project=${{ matrix.browser }}

    - name: Upload regression report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: regression-report-${{ matrix.browser }}
        path: playwright-report/
```

### CI Job: `nightly`

```yaml
nightly:
  runs-on: ubuntu-latest
  # Scheduled job: goes in the separate scheduled workflow (SKILL.md,
  # Multi-Domain CI Workflow Merging), cron: '0 2 * * *'
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Install all Playwright browsers
      run: npx playwright install --with-deps

    - name: Build application
      run: {{BUILD_CMD}}

    - name: Run full test suite
      run: npx playwright test

    - name: Upload nightly report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: nightly-report
        path: playwright-report/
```

## Manual Testing Areas

Check these by hand; the generated specs cannot:

- **Visual regression** -- Layout and styling; the specs assert behavior, not appearance (add Percy or Applitools to automate it)
- **Exploratory testing** -- Paths outside the scripted specs, where unexpected behavior hides
- **Real-device interactions** -- Swipe, pinch-to-zoom and device-specific rendering beyond browser emulation

**Selector Priority (from framework):**

| Priority | Selector Type | Reliability |
|----------|---------------|-------------|
| 1 | `data-testid` | Highest |
| 2 | ID | High |
| 3 | ARIA role/label | Medium-High |
| 4 | CSS class (stable) | Medium |
| 5 | Text content | Low |

**CI Tier Targets (from framework):**

| Tier | Execution Time | Trigger |
|------|---------------|---------|
| Smoke | < 5 minutes | Every deployment |
| Regression | 30-60 minutes | PR merge, nightly |
| Nightly | Full suite | Scheduled 2 AM daily |
