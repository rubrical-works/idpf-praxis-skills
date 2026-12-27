# CI/CD Patterns for Playwright
**Version:** v0.33.0
Workflow templates for running Playwright tests in CI. Action pins, the Node version and the Docker image come from `playwright-setup.config.json` (`ci.*`), read at SKILL.md Step 0; when a template and the config differ, the config wins.
## Docker Image Tag
Every container template below uses `mcr.microsoft.com/playwright:v<playwright-version>-noble`. Replace `<playwright-version>` with the project's installed Playwright version (`verify.packageCheckCommand` prints it). The tag must match that version: an image built for another version holds browser builds the project's Playwright cannot find. Update the tag in the same change that upgrades the package.
## GitHub Actions
### Basic Workflow
```yaml
name: Playwright Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests
        run: npx playwright test

      - uses: actions/upload-artifact@v5
        if: ${{ !cancelled() }}
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```
The upload condition keeps the report when tests fail and skips it when the run is cancelled.
**Browser caching:** do not add an `actions/cache` step for the browser binaries. Playwright does not recommend it: restoring the cache takes about as long as downloading the browsers, and the Linux system libraries cannot be cached.
### Sharded Tests (Parallel)
The basic workflow with a shard matrix. Only the changed keys are shown:
```yaml
jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        shard: [1/4, 2/4, 3/4, 4/4]

    steps:
      # checkout, setup-node, npm ci and browser install as in the basic workflow

      - name: Run Playwright tests
        run: npx playwright test --shard=${{ matrix.shard }}

      - uses: actions/upload-artifact@v5
        if: ${{ !cancelled() }}
        with:
          name: playwright-report-${{ strategy.job-index }}
          path: playwright-report/
```
## GitLab CI
```yaml
# .gitlab-ci.yml
stages:
  - test

playwright:
  stage: test
  image: mcr.microsoft.com/playwright:v<playwright-version>-noble
  script:
    - npm ci
    - npx playwright test
  artifacts:
    when: always
    paths:
      - playwright-report/
    expire_in: 1 week
```
**npm cache:** add a `cache:` block with `key: ${CI_COMMIT_REF_SLUG}` and `paths: [.npm/]`, and change the install line to `npm ci --cache .npm --prefer-offline`.
**Shards:** add `parallel: 4` and change the test line to `npx playwright test --shard=$CI_NODE_INDEX/$CI_NODE_TOTAL`.
## Jenkins
```groovy
pipeline {
    agent {
        docker {
            image 'mcr.microsoft.com/playwright:v<playwright-version>-noble'
        }
    }

    stages {
        stage('Install') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Test') {
            steps {
                sh 'npx playwright test'
            }
        }
    }

    post {
        always {
            publishHTML(target: [
                allowMissing: false,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'playwright-report',
                reportFiles: 'index.html',
                reportName: 'Playwright Report'
            ])
        }
    }
}
```
**Without Docker:** replace the `agent` block with `agent { label 'playwright' }` and add `sh 'npx playwright install --with-deps'` after `npm ci` in the Install stage. The agent's user needs sudo for the system libraries, or the libraries pre-installed.
## CircleCI
```yaml
# .circleci/config.yml
version: 2.1

jobs:
  test:
    docker:
      - image: mcr.microsoft.com/playwright:v<playwright-version>-noble
    steps:
      - checkout
      - run: npm ci
      - run: npx playwright test
      - store_artifacts:
          path: playwright-report

workflows:
  test:
    jobs:
      - test
```
## Azure Pipelines
```yaml
# azure-pipelines.yml
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: UseNode@1
    inputs:
      version: '24'

  - script: npm ci
    displayName: 'Install dependencies'

  - script: npx playwright install --with-deps
    displayName: 'Install Playwright browsers'

  - script: npx playwright test
    displayName: 'Run Playwright tests'

  - task: PublishTestResults@2
    condition: always()
    inputs:
      testResultsFormat: 'JUnit'
      testResultsFiles: 'test-results/junit.xml'

  - task: PublishPipelineArtifact@1
    condition: always()
    inputs:
      targetPath: 'playwright-report'
      artifact: 'playwright-report'
```
`PublishTestResults@2` needs the JUnit reporter enabled in the Playwright config, writing to `test-results/junit.xml`.
## Docker Compose (Local CI Simulation)
```yaml
# docker-compose.test.yml
services:
  playwright:
    image: mcr.microsoft.com/playwright:v<playwright-version>-noble
    working_dir: /app
    ipc: host
    volumes:
      - .:/app
      - node_modules:/app/node_modules
    command: sh -c "npm ci && npx playwright test"

volumes:
  node_modules:
```
```bash
# Run tests locally in a CI-like environment
docker compose -f docker-compose.test.yml up --abort-on-container-exit
```
## Environment Variables
| Variable | Purpose | Example |
|----------|---------|---------|
| `CI` | Marks a CI run | `true` (set by most CI systems) |
| `PLAYWRIGHT_BROWSERS_PATH` | Custom browser location | `/opt/pw-browsers` |
| `DEBUG` | Debug logging | `pw:api` |
```yaml
# GitHub Actions
env:
  PLAYWRIGHT_BROWSERS_PATH: ${{ github.workspace }}/pw-browsers

# GitLab CI
variables:
  PLAYWRIGHT_BROWSERS_PATH: ${CI_PROJECT_DIR}/pw-browsers
```
## Debug Output in CI
```yaml
# GitHub Actions
- name: Run Playwright tests
  run: npx playwright test
  env:
    DEBUG: pw:api
```
