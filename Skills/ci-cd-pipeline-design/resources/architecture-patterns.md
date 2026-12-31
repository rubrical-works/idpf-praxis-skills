# Pipeline Architecture Patterns
**Version:** v0.36.0
## Pattern Selection Guide
| Project Type | Recommended Pattern | Watch for |
|--------------|---------------------|-----------|
| Simple app | Linear | Sequential, so slow as stages grow |
| Microservices | Parallel + Matrix | More configuration; may raise runner cost |
| Monorepo | Fan-out/Fan-in | Change detection can miss a dependency between components |
| Enterprise | Multi-environment | Needs environment-scoped secrets and approvals |
| Mobile | Matrix (platform) | Resource use grows with every axis |
## Linear Pipeline
### Structure
```
┌──────────┐   ┌───────┐   ┌──────────┐   ┌────────┐   ┌────────┐
│ Checkout │ → │ Build │ → │   Test   │ → │ Deploy │ → │ Verify │
└──────────┘   └───────┘   └──────────┘   └────────┘   └────────┘
```
### Configuration
```yaml
# GitHub Actions
jobs:
  pipeline:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

      - name: Build
        run: npm run build

      - name: Test
        run: npm test

      - name: Deploy
        run: ./deploy.sh

      - name: Verify
        run: ./smoke-test.sh
```
## Parallel Pipeline
### Structure
```
             ┌─────────────┐
         ┌───│ Unit Tests  │───┐
         │   └─────────────┘   │
         │   ┌─────────────┐   │
┌──────┐ ├───│ Lint        │───┤ ┌────────┐
│Build │─┼───│             │───┼─│ Deploy │
└──────┘ │   └─────────────┘   │ └────────┘
         │   ┌─────────────┐   │
         └───│ Security    │───┘
             └─────────────┘
```
### Configuration
```yaml
# GitHub Actions
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm run build
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: build
          path: dist/

  unit-tests:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm test

  lint:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm run lint

  security:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm audit

  deploy:
    needs: [unit-tests, lint, security]
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh
```
## Matrix Pipeline
### Structure
```
             ┌────────────────────┐
         ┌───│ Node 22 / Ubuntu   │───┐
         │   └────────────────────┘   │
         │   ┌────────────────────┐   │
┌──────┐ ├───│ Node 24 / Ubuntu   │───┤ ┌─────────┐
│Build │─┼───│                    │───┼─│ Combine │
└──────┘ │   └────────────────────┘   │ └─────────┘
         │   ┌────────────────────┐   │
         └───│ Node 26 / Ubuntu   │───┘
             └────────────────────┘
```
### Configuration
```yaml
# GitHub Actions
jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
        node: [22, 24, 26]
      fail-fast: false
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: ${{ matrix.node }}
      - run: npm ci
      - run: npm test
```
## Fan-out/Fan-in
### Structure
```
              ┌──────────────┐
          ┌───│ Frontend     │───┐
          │   └──────────────┘   │
          │   ┌──────────────┐   │   ┌─────────────────┐
┌──────┐  ├───│ Backend      │───┼───│ Integration     │
│Parse │──┤   └──────────────┘   │   │ Tests           │
└──────┘  │   ┌──────────────┐   │   └─────────────────┘
          ├───│ Database     │───┤
          │   └──────────────┘   │
          │   ┌──────────────┐   │
          └───│ Infrastructure│──┘
              └──────────────┘
```
### Configuration
```yaml
# GitHub Actions (Monorepo)
jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      frontend: ${{ steps.changes.outputs.frontend }}
      backend: ${{ steps.changes.outputs.backend }}
    steps:
      - uses: dorny/paths-filter@ceb8a2b8f2d89434be7ff52d3de7ec3738c5cc9d # v4.0.3
        id: changes
        with:
          filters: |
            frontend:
              - 'frontend/**'
            backend:
              - 'backend/**'

  frontend:
    needs: changes
    if: needs.changes.outputs.frontend == 'true'
    runs-on: ubuntu-latest
    steps:
      - run: cd frontend && npm test

  backend:
    needs: changes
    if: needs.changes.outputs.backend == 'true'
    runs-on: ubuntu-latest
    steps:
      - run: cd backend && npm test

  integration:
    needs: [frontend, backend]
    if: always()
    runs-on: ubuntu-latest
    steps:
      - run: ./integration-tests.sh
```
## Trunk-Based Pipeline
### Structure
```
Feature Branch:
  ┌──────┐   ┌──────┐
  │Build │ → │ Test │ → PR Review
  └──────┘   └──────┘

Main Branch:
  ┌──────┐   ┌──────┐   ┌─────────┐   ┌────────────┐
  │Build │ → │ Test │ → │ Staging │ → │ Production │
  └──────┘   └──────┘   └─────────┘   └────────────┘
```
### Configuration
```yaml
# GitHub Actions
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm ci
      - run: npm test

  deploy-staging:
    needs: ci
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - run: ./deploy.sh staging

  deploy-production:
    needs: deploy-staging
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: ./deploy.sh production
```
## GitFlow Pipeline
### Structure
```
Feature:     Build → Test
Develop:     Build → Test → Deploy Dev
Release:     Build → Test → Deploy Staging
Hotfix:      Build → Test → Deploy Staging → Prod
Main:        Build → Test → Deploy Production
```
### Configuration
```yaml
# GitHub Actions
on:
  push:
    branches:
      - main
      - develop
      - 'release/**'
      - 'feature/**'
      - 'hotfix/**'

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm test

  deploy-dev:
    needs: ci
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    environment: development
    steps:
      - run: ./deploy.sh dev

  deploy-staging:
    needs: ci
    if: startsWith(github.ref, 'refs/heads/release/') || startsWith(github.ref, 'refs/heads/hotfix/')
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - run: ./deploy.sh staging

  deploy-production:
    needs: ci
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: ./deploy.sh production
```
## Performance Optimization
### Caching
```yaml
- uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
  with:
    path: ~/.npm
    key: ${{ runner.os }}-node-${{ hashFiles('**/package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-node-
```
### Selective Execution
```yaml
# Only run on changed paths
paths:
  - 'src/**'
  - 'package.json'
paths-ignore:
  - '**.md'
  - 'docs/**'
```
### Concurrency Control
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```
