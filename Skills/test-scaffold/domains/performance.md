# Performance Domain Module

**Source:** `Domains/Performance/`
**Tools:** k6
**Test Types:** Load, Stress, Spike, Soak/Endurance

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `tests/perf/load-test.js`, `tests/perf/soak-test.js`, `tests/perf/thresholds.json`, CI job `load-test`, CI job `soak-test`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
wait-on
```

The `wait-on` package is used for CI server readiness checks.

**Tools (not packages):** k6 is a standalone binary, not an npm package, so it stays out of the Step 4 install line. Install it with `brew install k6` (macOS) or `winget install k6 --source winget` (Windows, the official package); for Linux and other options see [Install k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). CI jobs install it with `grafana/setup-k6-action`.

## Generated Artifacts

### Artifact 1: `tests/perf/load-test.js`

k6 load test script with configurable stages, thresholds, and tagged requests per discovered route.

```javascript
// tests/perf/load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');

// Load profile: ramp up, steady state, ramp down
export const options = {
  stages: [
    { duration: '2m', target: 50 },   // Ramp up to 50 VUs
    { duration: '5m', target: 50 },   // Steady state at 50 VUs
    { duration: '2m', target: 100 },  // Ramp up to 100 VUs
    { duration: '5m', target: 100 },  // Steady state at 100 VUs
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    'http_req_duration': ['p(95)<500', 'p(99)<1000'],
    'http_req_failed': ['rate<0.01'],
    'http_reqs': ['rate>100'],
    'errors': ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:{{PORT}}';

// Discovered routes — replace or extend with actual routes
const routes = [
  { path: '/', name: 'homepage' },
  { path: '/api/health', name: 'health' },
  // {{DISCOVERED_ROUTES}}
];

export default function () {
  for (const route of routes) {
    const res = http.get(`${BASE_URL}${route.path}`, {
      tags: { name: route.name },
    });

    check(res, {
      [`${route.name} status 200`]: (r) => r.status === 200,
      [`${route.name} duration < 500ms`]: (r) => r.timings.duration < 500,
    });

    errorRate.add(res.status !== 200);
    responseTime.add(res.timings.duration);
  }

  sleep(1); // Think time between iterations
}

export function handleSummary(data) {
  return {
    'results/load-test-summary.json': JSON.stringify(data, null, 2),
  };
}
```

### Artifact 2: `tests/perf/soak-test.js`

Long-running endurance test to detect memory leaks and degradation over sustained load.

```javascript
// tests/perf/soak-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

// Soak profile from the CI job's --env flags. These are script variables, not
// k6 options: K6_DURATION/K6_VUS would override options.stages and skip the ramp.
const SOAK_DURATION = __ENV.SOAK_DURATION || '4h';
const SOAK_VUS = Number(__ENV.SOAK_VUS || 100);

export const options = {
  stages: [
    { duration: '5m', target: SOAK_VUS },  // Ramp up
    { duration: SOAK_DURATION, target: SOAK_VUS },  // Sustained load (4 hours by default)
    { duration: '5m', target: 0 },    // Ramp down
  ],
  thresholds: {
    'http_req_duration': ['p(95)<500', 'p(99)<1500'],
    'http_req_failed': ['rate<0.01'],
    'errors': ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:{{PORT}}';

export default function () {
  const res = http.get(`${BASE_URL}/api/health`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  errorRate.add(res.status !== 200);
  sleep(1);
}

export function handleSummary(data) {
  return {
    'results/soak-test-summary.json': JSON.stringify(data, null, 2),
  };
}
```

### Artifact 3: `tests/perf/thresholds.json`

Centralized threshold definitions for pass/fail criteria across test types.

```json
{
  "load": {
    "http_req_duration_p95": 500,
    "http_req_duration_p99": 1000,
    "http_req_failed_rate": 0.01,
    "http_reqs_rate": 100,
    "description": "Standard load test thresholds for expected traffic"
  },
  "stress": {
    "http_req_duration_p95": 1000,
    "http_req_duration_p99": 2000,
    "http_req_failed_rate": 0.05,
    "http_reqs_rate": 50,
    "description": "Relaxed thresholds for stress testing beyond capacity"
  },
  "soak": {
    "http_req_duration_p95": 500,
    "http_req_duration_p99": 1500,
    "http_req_failed_rate": 0.01,
    "http_reqs_rate": 100,
    "description": "Endurance thresholds — same as load but over 4+ hours"
  },
  "spike": {
    "http_req_duration_p95": 2000,
    "http_req_duration_p99": 5000,
    "http_req_failed_rate": 0.05,
    "http_reqs_rate": 50,
    "description": "Spike thresholds — tolerant of brief latency spikes"
  }
}
```

### CI Job: `load-test`

```yaml
load-test:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Build application
      run: {{BUILD_CMD}}

    - name: Start server
      run: {{START_CMD}} &

    - name: Wait for server
      run: npx wait-on http://localhost:{{PORT}} --timeout 30000

    - name: Setup k6
      uses: grafana/setup-k6-action@v1

    - name: Run k6 load test
      uses: grafana/run-k6-action@v1
      with:
        path: tests/perf/load-test.js
        flags: --env BASE_URL=http://localhost:{{PORT}}

    - name: Upload results
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: load-test-results
        path: results/
```

### CI Job: `soak-test`

```yaml
soak-test:
  runs-on: ubuntu-latest
  # Scheduled job: goes in the separate scheduled workflow (SKILL.md,
  # Multi-Domain CI Workflow Merging), never in the push/PR workflow
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Build application
      run: {{BUILD_CMD}}

    - name: Start server
      run: {{START_CMD}} &

    - name: Wait for server
      run: npx wait-on http://localhost:{{PORT}} --timeout 30000

    - name: Setup k6
      uses: grafana/setup-k6-action@v1

    - name: Run k6 soak test
      uses: grafana/run-k6-action@v1
      with:
        path: tests/perf/soak-test.js
        flags: --env BASE_URL=http://localhost:{{PORT}} --env SOAK_DURATION=4h --env SOAK_VUS=100

    - name: Upload results
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: soak-test-results
        path: results/
```

## Manual Testing Areas

Check these by hand; the generated scripts and jobs cannot:

- **Workload model** -- Whether the stages and VU counts match production traffic patterns and peaks; the scripts run whatever profile they are given
- **Results analysis** -- Correlating latency percentiles with infrastructure metrics to find the bottleneck; k6 reports pass or fail against thresholds only
- **Environment parity** -- Whether the test environment is close enough to production capacity for the numbers to mean anything

**Key Metrics (from framework):**

| Metric | Description | Target |
|--------|-------------|--------|
| Response Time (p50) | Median response time | < 200ms |
| Response Time (p95) | 95th percentile | < 500ms |
| Response Time (p99) | 99th percentile | < 1000ms |
| Error Rate | Failed requests / total | < 0.1% |
| Apdex | Application Performance Index | > 0.9 |
