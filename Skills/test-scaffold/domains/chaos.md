# Chaos Domain Module

**Source:** `Domains/Chaos/`
**Tools:** Toxiproxy, stress-ng
**Principle:** Proactively test system resilience by introducing controlled failures to discover weaknesses before production incidents.

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `chaos/experiments/latency-injection.json`, `chaos/experiments/service-unavailable.json`, `chaos/toxiproxy.json`, `chaos/abort-conditions.md`, `RUNBOOK.md`, CI job `chaos-test`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
toxiproxy-node-client
```

## Generated Artifacts

### Artifact 1: `chaos/experiments/latency-injection.json`

Toxiproxy-based latency injection experiment with hypothesis and abort conditions.

```json
{
  "name": "latency-injection-api",
  "hypothesis": {
    "given": "API responds with p99 < 500ms under normal load",
    "when": "500ms latency is injected on upstream dependency",
    "then": "Timeouts trigger graceful degradation; error rate stays below 1%; circuit breaker opens within 10s"
  },
  "steadyState": {
    "p99Latency": "<500ms",
    "errorRate": "<0.1%",
    "throughput": ">100rps"
  },
  "fault": {
    "type": "latency",
    "target": "upstream-service",
    "toxicConfig": {
      "type": "latency",
      "attributes": {
        "latency": 500,
        "jitter": 100
      }
    },
    "duration": "5m",
    "scope": "single-upstream"
  },
  "blastRadius": {
    "targetScope": "Single upstream proxy",
    "userImpact": "Degraded response time, no data loss",
    "durationLimit": "5 minutes",
    "autoRollback": "Error rate > 5%"
  }
}
```

### Artifact 2: `chaos/experiments/service-unavailable.json`

Dependency failure experiment simulating complete upstream outage.

```json
{
  "name": "service-unavailable-upstream",
  "hypothesis": {
    "given": "System operates normally with all dependencies healthy",
    "when": "Primary upstream dependency becomes completely unavailable",
    "then": "Circuit breaker activates within 10s; cached/fallback responses served; no cascading failure"
  },
  "steadyState": {
    "successRate": ">99.9%",
    "p99Latency": "<500ms",
    "errorRate": "<0.1%"
  },
  "fault": {
    "type": "service_unavailable",
    "target": "upstream-service",
    "toxicConfig": {
      "type": "timeout",
      "attributes": {
        "timeout": 0
      }
    },
    "duration": "3m",
    "scope": "single-dependency"
  },
  "blastRadius": {
    "targetScope": "Single dependency proxy",
    "userImpact": "Fallback responses or degraded feature",
    "durationLimit": "3 minutes",
    "autoRollback": "Error rate > 5% OR data integrity concern"
  }
}
```

### Artifact 3: `chaos/toxiproxy.json`

Toxiproxy proxy configuration for local and CI chaos testing.

```json
{
  "proxies": [
    {
      "name": "upstream-service",
      "listen": "127.0.0.1:18080",
      "upstream": "127.0.0.1:8080",
      "enabled": true
    },
    {
      "name": "database",
      "listen": "127.0.0.1:15432",
      "upstream": "127.0.0.1:5432",
      "enabled": true
    },
    {
      "name": "cache",
      "listen": "127.0.0.1:16379",
      "upstream": "127.0.0.1:6379",
      "enabled": true
    }
  ]
}
```

### Artifact 4: `chaos/abort-conditions.md`

```markdown
# Abort Conditions

**Immediately halt any chaos experiment if ANY of these conditions are met.**

## Automatic Abort Thresholds

| Condition | Threshold | Action |
|-----------|-----------|--------|
| Error rate | > 5% | Stop fault injection immediately |
| Latency p99 | > 5000ms | Stop fault injection immediately |
| Data loss | Any detected | Stop fault injection, trigger rollback |
| Cascading failure | Detected in secondary services | Stop fault injection immediately |
| Unresponsive system | No metrics for > 30s | Stop fault injection, verify health |

## Manual Abort Triggers

- Revenue impact detected (e.g., failed transactions)
- Customer complaints received
- On-call escalation triggered
- Participant calls "ABORT" on communication channel

## Post-Abort Actions

1. Remove all fault injections
2. Verify system recovery to steady state
3. Document timeline of events
4. Create incident report if customer impact occurred
5. Review abort conditions for accuracy
```

### Artifact 5: `RUNBOOK.md`

````markdown
# Chaos Experiment Runbook

## Pre-Experiment Checklist

- [ ] Hypothesis documented in experiment JSON
- [ ] Abort conditions reviewed and agreed upon
- [ ] Toxiproxy running and proxies configured
- [ ] Monitoring dashboards open
- [ ] Baseline metrics captured
- [ ] Team notified in communication channel
- [ ] Rollback procedure tested

## Running an Experiment

### 1. Start Toxiproxy

```bash
toxiproxy-server &
toxiproxy-cli create -l 127.0.0.1:18080 -u 127.0.0.1:8080 upstream-service
```

### 2. Verify Steady State

Confirm all metrics are within normal ranges before injecting faults.

### 3. Inject Fault

```bash
# Latency injection (a toxic's name defaults to <type>_<stream>; -n makes it explicit)
toxiproxy-cli toxic add -n latency_downstream -t latency -a latency=500 -a jitter=100 upstream-service

# Service unavailable (timeout with 0)
toxiproxy-cli toxic add -n timeout_downstream -t timeout -a timeout=0 upstream-service
```

### 4. Observe and Record

- Monitor dashboards for metric changes
- Record timestamps of key events
- Note any unexpected behavior

### 5. End Experiment

```bash
# Remove the injected toxic by name
toxiproxy-cli toxic remove -n latency_downstream upstream-service
```

### 6. Verify Recovery

Confirm metrics return to steady state within expected timeframe.

## Emergency: Abort Experiment

```bash
# Remove the known toxics by name
toxiproxy-cli toxic remove -n latency_downstream upstream-service
toxiproxy-cli toxic remove -n timeout_downstream upstream-service

# Reset everything: enables all proxies and removes every active toxic
curl -X POST http://localhost:8474/reset
```
````

### CI Job: `chaos-test`

```yaml
chaos-test:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    # /usr/local/bin is root-owned on GitHub-hosted runners: write it with sudo.
    # A shell redirect would run as the runner user, so wget writes the file (-O).
    - name: Install Toxiproxy
      run: |
        sudo wget -qO /usr/local/bin/toxiproxy-server https://github.com/Shopify/toxiproxy/releases/latest/download/toxiproxy-server-linux-amd64
        sudo wget -qO /usr/local/bin/toxiproxy-cli https://github.com/Shopify/toxiproxy/releases/latest/download/toxiproxy-cli-linux-amd64
        sudo chmod +x /usr/local/bin/toxiproxy-server /usr/local/bin/toxiproxy-cli

    - name: Start Toxiproxy
      run: |
        toxiproxy-server &
        sleep 2

    - name: Configure proxies
      run: |
        toxiproxy-cli create -l 127.0.0.1:18080 -u 127.0.0.1:8080 upstream-service

    - name: Build and start application
      run: |
        {{BUILD_CMD}}
        {{START_CMD}} &
      env:
        UPSTREAM_URL: 'http://127.0.0.1:18080'

    - name: Wait for application
      run: npx wait-on http://localhost:{{PORT}} --timeout 30000

    - name: Run chaos experiments
      run: {{RUN_SCRIPT}} test:chaos

    - name: Upload chaos report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: chaos-report
        path: chaos/results/
```

## Manual Testing Areas

Check these by hand; the generated experiments and jobs cannot:

- **Hypothesis judgment** -- Whether observed behavior confirms the hypothesis or reveals a new weakness; the experiments record metrics, not their meaning
- **Blast radius and approval** -- Whether an experiment is safe for its target environment, with the sign-off the Progressive Complexity table requires; no artifact gates on it
- **Cascades beyond the proxies** -- Effects in services Toxiproxy does not front, visible only in their own monitoring

**Progressive Complexity (from framework):**

| Stage | Scope | Environment | Approval |
|-------|-------|-------------|----------|
| 1 | Single instance | Development | Self |
| 2 | Single instance | Staging | Team lead |
| 3 | Multiple instances | Staging | Engineering manager |
| 4 | Single instance | Production (canary) | SRE lead |
| 5 | Multiple instances | Production | VP Engineering |
