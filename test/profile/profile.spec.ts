import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect } from "chai";

describe("packaged Copilot profile", () => {
  const profilePath = resolve(__dirname, "../../copilot-profile/evm-smart-contract-engineer.md");
  const profile = readFileSync(profilePath, "utf8");

  it("includes valid discovery metadata and provenance", () => {
    expect(profile).to.match(/^---\nname: evm-smart-contract-engineer\ndescription:/);
    expect(profile).to.contain("powered-by/skill-creator");
  });

  it("covers the six required blockchain workflows", () => {
    for (const requirement of [
      "network connectivity",
      "generating contract code",
      "Hardhat unit tests",
      "deployments",
      "read-only contract queries",
      "state-changing calls",
    ]) {
      expect(profile).to.contain(requirement);
    }
  });

  it("requires confirmation for write operations", () => {
    expect(profile).to.contain("explicitly confirms that exact preview");
    expect(profile).to.contain("configured networks");
  });

  it("delegates the six workflows to the local skill", () => {
    expect(profile).to.contain("workflow/SKILL.md");
    expect(profile).to.contain("Do not require or mention an MCP server/client");

    for (const workflow of [
      "network connectivity detection",
      "generating contract code",
      "Hardhat unit tests",
      "deployments on configured networks",
      "read-only contract queries",
      "state-changing calls on configured networks",
    ]) {
      expect(profile).to.contain(workflow);
    }
  });
});
