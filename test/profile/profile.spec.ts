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

  it("requires confirmation and rejects mainnet writes", () => {
    expect(profile).to.contain("explicitly confirms that exact operation ID");
    expect(profile).to.contain("Refuse all `mainnet` deployment and invocation requests");
  });

  it("delegates verifiable and chain-facing actions to the MCP server", () => {
    for (const tool of [
      "detect_network",
      "compile_and_test",
      "deploy_contract",
      "query_contract",
      "invoke_contract_method",
    ]) {
      expect(profile).to.contain(tool);
    }
    expect(profile).to.contain("Do not execute direct RPC calls");
  });
});
