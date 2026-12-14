# Security Domain Module

**Source:** `Domains/Security/`
**Tools:** Semgrep (SAST), OWASP ZAP (DAST), Gitleaks (Secret Scanning), Snyk (SCA)
**Coverage:** OWASP Top 10:2025

## Contents

- [Required Packages](#required-packages)
- [Generated Artifacts](#generated-artifacts) — `.semgrep.yml`, `.zap/rules.tsv`, `.gitleaks.toml`, `security-gates.json`, CI job `sast`, CI job `sca`, CI job `secret-scan`, CI job `dast`
- [Manual Testing Areas](#manual-testing-areas)

## Required Packages

```
wait-on
```

**Note:** Security tools are primarily CLI binaries and GitHub Actions, not npm packages. Semgrep runs from its `semgrep/semgrep` container image; Gitleaks and ZAP run from their GitHub Actions or standalone installers. Snyk requires `SNYK_TOKEN` as a secret.

## Generated Artifacts

### Artifact 1: `.semgrep.yml`

Semgrep SAST configuration targeting the OWASP Top 10:2025 with custom rules for common web vulnerabilities.

```yaml
# .semgrep.yml — custom project rules. Registry rulesets (p/owasp-top-ten,
# p/typescript) are added with --config in the sast job, not listed here.
rules:
  - id: no-hardcoded-secrets
    patterns:
      - pattern: |
          $KEY = "..."
      - metavariable-regex:
          metavariable: $KEY
          regex: (password|secret|api_key|token|private_key)
    message: "Hardcoded secret detected in variable '$KEY'. Use environment variables or a secrets manager."
    severity: ERROR
    languages: [javascript, typescript]

  - id: no-eval
    pattern: eval(...)
    message: "eval() is a security risk — potential code injection (CWE-95). Use safer alternatives."
    severity: ERROR
    languages: [javascript, typescript]

  - id: no-innerhtml
    pattern: $EL.innerHTML = ...
    message: "Direct innerHTML assignment is an XSS risk (CWE-79). Use textContent or a sanitizer."
    severity: WARNING
    languages: [javascript, typescript]

  - id: no-sql-string-concat
    pattern: |
      $QUERY = "..." + $INPUT + "..."
    message: "SQL string concatenation detected — potential SQL injection (CWE-89). Use parameterized queries."
    severity: ERROR
    languages: [javascript, typescript]

  - id: no-unvalidated-redirect
    patterns:
      - pattern: |
          res.redirect($URL)
      - pattern-not: |
          res.redirect("/...")
    message: "Unvalidated redirect detected (CWE-601). Validate redirect URLs against an allowlist."
    severity: WARNING
    languages: [javascript, typescript]
```

### Artifact 2: `.zap/rules.tsv`

OWASP ZAP rules file for the full scan in the `dast` job: one line per ZAP alert rule id, with the action to take — `IGNORE`, `INFO` or `FAIL` (an unlisted rule stays a warning). ZAP's highest risk level is High, so the `FAIL` lines name the High alerts the DAST gate fails on (`security-gates.json` `dast.failOn`): every High-risk Active and Passive scan rule, release and beta, listed on ZAP's alert reference (https://www.zaproxy.org/docs/alerts/). The list was read from that page on 2026-12-13. High-risk rules whose status there is alpha, such as 40024 (SQL Injection - SQLite (Time Based)) and 40015, are left out: the stable ZAP image the action runs does not ship alpha scan rules. A beta rule that the ZAP image does not install never fires, so its line is harmless. The full scan matches a rules-file line by scan rule (plugin) id only: in zaproxy/zaproxy `docker/zap_common.py`, `load_config` maps each id as read to its level, and `print_rule` and `zap_get_alerts` look an alert up by its `pluginId`, with no use of the alert reference (read at tag v2.17.1, the latest stable ZAP release, on 2026-12-13; the action runs the `ghcr.io/zaproxy/zaproxy:stable` image by default). So a `FAIL` applies to every alert that rule raises, and a sub-alert key such as 40040-3 never matches. A rule whose High alert is only one sub-alert among Medium or Low ones therefore either FAILs whole or warns whole. 40014 (Cross Site Scripting (Persistent)), 10097 (Hash Disclosure), 10032 (Viewstate) and 20020 (Version with Known Vulnerabilities) are mixed-risk but FAILed on purpose: a stored XSS or a crackable password hash outweighs letting their Low sibling alerts (the JSON-response XSS weakness, salted or plain digests) warn; 10032's High sub-alert, Viewstate without MAC Signature, fires only on ASP.NET apps; and 20020's High sub-alerts are PHP and Apache HTTP Server versions with known vulnerabilities. Their lower-risk alerts fail the job too. 40040 (CORS Misconfiguration) stays unlisted, so the whole rule warns: its lower-risk CORS sub-alerts would make the job noisy. The beta rules 20016 (Cross-Domain Misconfiguration), 40013 (Session ID Expiry Time/Max-Age) and 40025 (Proxy Disclosure) stay unlisted too, so each whole rule warns, its High sub-alert included. ZAP's WebSocket rules, such as 110005, are not among the full scan's HTTP Active and Passive rules, so none is listed. Medium alerts such as a missing CSP or anti-clickjacking header stay unlisted too, so they warn, matching `warnOn`. When the pinned `zaproxy/action-full-scan` version is bumped, re-check the `FAIL` lines against that page. The scan crawls from the `target` URL the job gives it.

```text
6	FAIL	(Path Traversal)
7	FAIL	(Remote File Inclusion)
41	FAIL	(Source Code Disclosure - Git)
43	FAIL	(Source Code Disclosure - File Inclusion)
10028	FAIL	(Off-site Redirect)
10032	FAIL	(Viewstate)
10034	FAIL	(Heartbleed OpenSSL Vulnerability (Indicative))
10045	FAIL	(Source Code Disclosure - /WEB-INF Folder)
10048	FAIL	(Remote Code Execution - Shell Shock)
10062	FAIL	(PII Disclosure)
10097	FAIL	(Hash Disclosure)
10107	FAIL	(Httpoxy - Proxy Header Misuse)
10115	FAIL	(Script Served From Malicious Domain (polyfill))
20015	FAIL	(Heartbleed OpenSSL Vulnerability)
20017	FAIL	(Source Code Disclosure - CVE-2012-1823)
20018	FAIL	(Remote Code Execution - CVE-2012-1823)
20019	FAIL	(External Redirect)
20020	FAIL	(Version with Known Vulnerabilities)
40009	FAIL	(Server Side Include)
40012	FAIL	(Cross Site Scripting (Reflected))
40014	FAIL	(Cross Site Scripting (Persistent))
40018	FAIL	(SQL Injection)
40019	FAIL	(SQL Injection - MySQL (Time Based))
40020	FAIL	(SQL Injection - Hypersonic SQL (Time Based))
40021	FAIL	(SQL Injection - Oracle (Time Based))
40022	FAIL	(SQL Injection - PostgreSQL (Time Based))
40026	FAIL	(Cross Site Scripting (DOM Based))
40027	FAIL	(SQL Injection - MsSQL (Time Based))
40031	FAIL	(Out of Band XSS)
40033	FAIL	(NoSQL Injection - MongoDB)
40043	FAIL	(Log4Shell)
40045	FAIL	(Spring4Shell)
40046	FAIL	(Server Side Request Forgery)
40047	FAIL	(Text4shell (CVE-2022-42889))
40048	FAIL	(Remote Code Execution (React2Shell))
90018	FAIL	(Advanced SQL Injection)
90019	FAIL	(Server Side Code Injection)
90020	FAIL	(Remote OS Command Injection)
90021	FAIL	(XPath Injection)
90023	FAIL	(XML External Entity Attack)
90024	FAIL	(Generic Padding Oracle)
90025	FAIL	(Expression Language Injection)
90026	FAIL	(SOAP Action Spoofing)
90029	FAIL	(SOAP XML Injection)
90034	FAIL	(Cloud Metadata Potentially Exposed)
90035	FAIL	(Server Side Template Injection)
90036	FAIL	(Server Side Template Injection (Blind))
90037	FAIL	(Remote OS Command Injection (Time Based))
90039	FAIL	(NoSQL Injection - MongoDB (Time Based))
10027	IGNORE	(Information Disclosure - Suspicious Comments)
10096	IGNORE	(Timestamp Disclosure)
```

**Note:** The full scan's `-c` option and the action's `rules_file_name` input both take this rules format, not an Automation Framework plan. To run an Automation Framework plan (contexts, spider and active-scan jobs in YAML), use `zaproxy/action-af` instead of the full-scan action.

### Artifact 3: `.gitleaks.toml`

Gitleaks secret scanning configuration with project-specific allowlists.

```toml
# .gitleaks.toml
title = "Gitleaks Configuration"

# Use default rules plus custom patterns
[extend]
useDefault = true

# Custom rules for project-specific patterns
[[rules]]
id = "generic-api-key"
description = "Generic API Key"
regex = '''(?i)(api[_-]?key|apikey)\s*[=:]\s*['"][a-zA-Z0-9]{20,}['"]'''
tags = ["key", "api"]

[[rules]]
id = "jwt-token"
description = "JWT Token"
regex = '''eyJ[a-zA-Z0-9_-]*\.eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*'''
tags = ["token", "jwt"]

# Allowlists — paths and patterns that are safe to ignore
[[allowlists]]
description = "Test fixtures, examples and placeholder values"
paths = [
  '''\.test\.ts$''',
  '''\.spec\.ts$''',
  '''fixtures/''',
  '''__mocks__/''',
  '''\.example$''',
  '''\.sample$''',
]
regexTarget = "match"
regexes = [
  '''EXAMPLE_''',
  '''placeholder''',
  '''test-secret''',
  '''dummy-key''',
]
```

### Artifact 4: `security-gates.json`

CI gate configuration defining pass/fail criteria per security scan type.

```json
{
  "gates": {
    "sast": {
      "failOn": ["critical", "high"],
      "warnOn": ["medium"],
      "allowOn": ["low"],
      "description": "Static analysis must pass with no critical or high findings"
    },
    "sca": {
      "failOn": ["critical", "high"],
      "warnOn": [],
      "allowOn": ["medium", "low"],
      "description": "Dependency scan must pass with no critical or high vulnerabilities (the sca job's --severity-threshold=high)"
    },
    "dast": {
      "failOn": ["high"],
      "warnOn": ["medium"],
      "allowOn": ["low", "informational"],
      "description": "Dynamic scan must pass with no high-risk findings (High is ZAP's highest risk level)"
    },
    "secrets": {
      "failOn": ["any"],
      "description": "Any detected secret is a hard failure"
    }
  },
  "remediationSLAs": {
    "critical": { "hours": 24, "description": "CVSS 9.0-10.0" },
    "high": { "days": 7, "description": "CVSS 7.0-8.9" },
    "medium": { "days": 30, "description": "CVSS 4.0-6.9" },
    "low": { "days": 90, "description": "CVSS 0.1-3.9" }
  }
}
```

**Note:** Each gate names levels on its own tool's scale. ZAP rates alerts High, Medium, Low and Informational and has no Critical level, so a `dast` gate on `critical` could never trigger: `dast.failOn` is `high`, the alerts the `.zap/rules.tsv` `FAIL` lines cover, and the Medium alerts it leaves unlisted warn, matching `warnOn`. Snyk rates vulnerabilities critical, high, medium and low. The `sca` job runs Snyk with `--severity-threshold=high`, which reports only high and critical vulnerabilities, and Snyk exits 1 (action needed) whenever it reports one, so the job fails on both: `sca.failOn` is `critical` and `high`. Medium and low vulnerabilities go unreported, so there is nothing to warn on: `sca.warnOn` is empty and they are allowed. Semgrep rates rule severity LOW, MEDIUM, HIGH or CRITICAL, and its older levels ERROR, WARNING and INFO match HIGH, MEDIUM and LOW (https://semgrep.dev/docs/writing-rules/rule-syntax, read 2026-12-13), so the `sast` gate names those four levels: a `.semgrep.yml` rule marked `ERROR` is high, a `failOn` level, and one marked `WARNING` is medium, a `warnOn` level. INFO is no separate level, so `sast.allowOn` is `low` alone. The `sast` job runs `semgrep scan` without `--error`, which would exit 1 on any finding whatever its severity, so every finding lands in `semgrep-results.json`; its gate step then runs `jq`, which the `semgrep/semgrep` image ships, over each result's `extra.severity` (https://github.com/semgrep/semgrep-interfaces/blob/main/semgrep_output_v1.atd, read 2026-12-14) and exits 1 only on `CRITICAL`, `HIGH` or `ERROR`, the `failOn` levels. Medium findings (`MEDIUM`, `WARNING`; `warnOn`) and low findings (`LOW`, `INFO`; `allowOn`) pass the job and stay in the uploaded `sast-results` artifact. With `semgrep ci`, the platform's own policies decide which findings fail the job, outside this gate.

### CI Job: `sast`

```yaml
sast:
  runs-on: ubuntu-latest
  container:
    image: semgrep/semgrep
  steps:
    - uses: actions/checkout@v7

    # With a Semgrep AppSec Platform token, run `semgrep ci` instead, with
    # env SEMGREP_APP_TOKEN: ${{ secrets.SEMGREP_APP_TOKEN }}; it applies the
    # platform's policies rather than the --config list below.
    - name: Run Semgrep SAST
      run: semgrep scan --config p/owasp-top-ten --config p/typescript --config .semgrep.yml --json --output semgrep-results.json

    # Fail only on the sast gate's failOn levels: CRITICAL, HIGH and the older
    # ERROR. Medium and low findings stay in semgrep-results.json.
    - name: Gate on critical and high findings
      run: jq -e '[.results[] | select(.extra.severity == "CRITICAL" or .extra.severity == "HIGH" or .extra.severity == "ERROR")] | length == 0' semgrep-results.json

    - name: Upload SAST results
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: sast-results
        path: semgrep-results.json
```

### CI Job: `sca`

```yaml
sca:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7

    - name: Setup Node
      uses: actions/setup-node@v7
      with:
        node-version: '24'

    - name: Install dependencies
      run: {{INSTALL_CMD}}

    - name: Run Snyk SCA
      uses: snyk/actions/node@master
      env:
        SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
      with:
        args: --severity-threshold=high --json-file-output=snyk-results.json

    - name: Upload SCA results
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: sca-results
        path: snyk-results.json
```

### CI Job: `secret-scan`

```yaml
secret-scan:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v7
      with:
        fetch-depth: 0

    # GITLEAKS_LICENSE is required when the repository belongs to a GitHub
    # organization (obtain one at gitleaks.io); personal accounts need none.
    # Results: the action writes no report file for a separate upload step. On
    # a leak it uploads its own SARIF artifact (GITLEAKS_ENABLE_UPLOAD_ARTIFACT,
    # true by default) and lists the findings in the job summary.
    - name: Run Gitleaks
      uses: gitleaks/gitleaks-action@v3
      env:
        GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        GITLEAKS_LICENSE: ${{ secrets.GITLEAKS_LICENSE }}
        GITLEAKS_CONFIG: .gitleaks.toml
        GITLEAKS_ENABLE_UPLOAD_ARTIFACT: true
```

### CI Job: `dast`

```yaml
dast:
  runs-on: ubuntu-latest
  needs: [sast, sca, secret-scan]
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

    - name: Start application
      run: {{START_CMD}} &

    - name: Wait for application
      run: npx wait-on http://localhost:{{PORT}} --timeout 30000

    - name: Run OWASP ZAP DAST
      uses: zaproxy/action-full-scan@v0.13.0
      with:
        target: 'http://localhost:{{PORT}}'
        rules_file_name: '.zap/rules.tsv'
        # Fail the job on a FAIL rule. -I stops WARN alerts (every rule the TSV
        # does not list) from failing it: the scan exits 1 on FAIL, 2 on WARN.
        fail_action: true
        cmd_options: '-I'
        allow_issue_writing: false

    - name: Upload DAST report
      if: always()
      uses: actions/upload-artifact@v7
      with:
        name: dast-report
        path: |
          report_html.html
          report_json.json
```

## Manual Testing Areas

Check these by hand; the generated scans cannot:

- **Threat modeling** -- Attack vectors specific to the application's architecture and data flows (OWASP Top 10:2025 A06:2025 Insecure Design); scanners match known patterns, not design flaws
- **Business logic and access control** -- Authorization bypass, privilege escalation and workflow manipulation that no generated scan exercises
- **Penetration testing** -- Manual exploitation that chains several findings, required at least every 12 months under PCI DSS

**Pipeline Gate Strategy (from framework):**

| Stage | Tool Type | Gate Criteria |
|-------|-----------|---------------|
| Commit | SAST | No critical/high issues |
| Commit | Secret Scan | No secrets detected |
| PR | SCA | No critical vulnerabilities |
| Pre-Deploy | DAST | No critical findings |
