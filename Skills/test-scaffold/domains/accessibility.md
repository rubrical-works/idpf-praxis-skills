# Accessibility Domain Module

**Source:** `Domains/Accessibility/`
**Tools:** axe-core, Lighthouse, Pa11y
**Target:** WCAG 2.2 Level AA

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `axe.config.js`, `tests/a11y/a11y.spec.ts`, `lighthouserc.json`, CI job `axe-scan`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
@axe-core/playwright
axe-core
@lhci/cli
wait-on
```

## Generated Artifacts

### Artifact 1: `axe.config.js`

axe-core configuration targeting WCAG 2.2 AA with severity-based reporting.

```javascript
// axe.config.js
module.exports = {
  rules: {
    // WCAG 2.2 Level AA ruleset
    'color-contrast': { enabled: true },        // SC 1.4.3
    'image-alt': { enabled: true },             // SC 1.1.1
    'label': { enabled: true },                 // SC 3.3.2
    'link-name': { enabled: true },             // SC 2.4.4
    'heading-order': { enabled: true },         // SC 2.4.6
    'page-has-heading-one': { enabled: true },  // SC 2.4.6
    'document-title': { enabled: true },        // SC 2.4.2
    'html-has-lang': { enabled: true },         // SC 3.1.1
    'valid-lang': { enabled: true },            // SC 3.1.1
    'bypass': { enabled: true },                // SC 2.4.1
    'region': { enabled: true },
    'aria-allowed-attr': { enabled: true },     // SC 4.1.2
    'aria-required-attr': { enabled: true },    // SC 4.1.2
    'aria-valid-attr': { enabled: true },       // SC 4.1.2
    'aria-valid-attr-value': { enabled: true }, // SC 4.1.2
    'target-size': { enabled: true },           // SC 2.5.8 (AA): 24×24 CSS px minimum; SC 2.5.5 (44×44) is AAA
  },
  // Not listed: SC 1.4.11 non-text contrast has no axe rule (check it by hand), and
  // focus-order-semantics is an experimental best-practice rule, not a WCAG check.
  tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
  resultTypes: ['violations', 'incomplete'],
  reporter: 'v2',
};
```

### Artifact 2: `tests/a11y/a11y.spec.ts`

Playwright-based accessibility test spec that scans discovered routes with axe-core.

```typescript
// tests/a11y/a11y.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Discovered routes — replace or extend with actual routes
const routes = [
  { path: '/', name: 'Homepage' },
  { path: '/login', name: 'Login' },
  // {{DISCOVERED_ROUTES}}
];

test.describe('Accessibility - WCAG 2.2 AA', () => {
  for (const route of routes) {
    test(`${route.name} (${route.path}) has no a11y violations`, async ({ page }) => {
      await page.goto(route.path);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      const violations = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );

      expect(violations, `${violations.length} a11y violation(s) found on ${route.path}`).toHaveLength(0);
    });
  }

  test('keyboard navigation — no focus traps on main flow', async ({ page }) => {
    await page.goto('/');
    // Tab through interactive elements and verify focus is never trapped
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => document.activeElement?.tagName);
      expect(focused).not.toBe('BODY'); // Focus should move, not reset
    }
  });
});
```

### Artifact 3: `lighthouserc.json`

Lighthouse CI configuration: an accessibility score gate plus page-weight and Core Web Vitals assertions. Lighthouse 12 removed budget files, so every limit is a Lighthouse CI assertion.

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:{{PORT}}/"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "first-contentful-paint": ["warn", { "maxNumericValue": 2000 }],
        "largest-contentful-paint": ["warn", { "maxNumericValue": 2500 }],
        "total-blocking-time": ["warn", { "maxNumericValue": 200 }],
        "cumulative-layout-shift": ["warn", { "maxNumericValue": 0.1 }],
        "total-byte-weight": ["warn", { "maxNumericValue": 512000 }]
      }
    },
    "upload": {
      "target": "filesystem",
      "outputDir": ".lighthouseci"
    }
  }
}
```

**Note:** The CI job starts the server before `lhci autorun`, so the config sets no `startServerCommand`. Add discovered routes to `collect.url` to gate them too.

### CI Job: `axe-scan`

```yaml
axe-scan:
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

    - name: Start server
      run: {{START_CMD}} &

    - name: Wait for server
      run: npx wait-on http://localhost:{{PORT}} --timeout 30000

    - name: Run axe accessibility tests
      run: npx playwright test tests/a11y/ --project=chromium

    - name: Run Lighthouse CI assertions
      run: npx lhci autorun

    - name: Upload a11y report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: a11y-report
        path: |
          playwright-report/
          .lighthouseci/
```

## Manual Testing Areas

Automated scanning covers roughly 30-40% of accessibility issues. Check these by hand; the generated artifacts cannot:

- **Screen reader output** -- What NVDA (Windows) or VoiceOver (macOS/iOS) announces, and in what order; axe checks the markup, not the speech
- **Focus order and visibility** -- Focus moves logically and stays visible through modal dialogs, route changes and dynamic updates (SC 2.4.3, 2.4.7); the spec only checks that focus leaves `<body>`
- **Non-text contrast and color-only meaning** -- Contrast of UI components and graphics (SC 1.4.11) and information carried by color alone (SC 1.4.1); axe covers neither fully

**Severity SLAs (from framework):**

| Severity | Impact | SLA |
|----------|--------|-----|
| Critical | Blocker for AT users | Before release |
| Serious | Major barrier | 30 days |
| Moderate | Degraded experience | 60 days |
| Minor | Inconvenience | 90 days |
