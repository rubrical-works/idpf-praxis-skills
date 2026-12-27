// Railway Infrastructure as Code template. Copy to .railway/railway.ts and adapt
// every value: repository, branch, commands, health check path and project name.
// Docs: https://docs.railway.com/infrastructure-as-code
//
// Requires the SDK in the repository (see iac.installSdk in the skill config).
// For an existing project, start from `railway config pull` instead of this file:
// by default the file owns every variable on its services, so a variable that
// exists on Railway but is not declared here must be marked preserve() or ignored.

import { defineRailway, github, project, service } from "railway/iac";

export default defineRailway(() => {
  const web = service("web", {
    source: github("owner/repo", { branch: "main" }),
    // Builds use Railpack. For a Dockerfile build, pass an object instead:
    // build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    build: "npm run build",
    start: "npm start",
    healthcheck: "/api/health",
    healthcheckTimeout: 30,
    replicas: 1,
  });

  return project("my-app", {
    resources: [web],
  });
});
