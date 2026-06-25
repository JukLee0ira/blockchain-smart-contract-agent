import { expect } from "chai";
import { resolve } from "node:path";

import { resolveWorkspaceProjectPath } from "../../src/compiler";
import { artifactInputSchema, invocationInputSchema, networkInputSchema } from "../../src/skill-schemas";

describe("skill schemas and workspace boundary", () => {
  it("accepts a complete local-network input", () => {
    const input = networkInputSchema.parse({
      name: "hardhat-local",
      rpc_url: "http://127.0.0.1:8545",
      expected_chain_id: 31337,
      environment: "local",
    });

    expect(input).to.include({ expected_chain_id: 31337 });
  });

  it("accepts a configured network reference by name", () => {
    const input = networkInputSchema.parse({ name: "hardhat-local" });

    expect(input).to.deep.equal({ name: "hardhat-local" });
  });

  it("rejects unknown network fields and malformed contract addresses", () => {
    expect(() => networkInputSchema.parse({
      name: "hardhat-local",
      rpc_url: "http://127.0.0.1:8545",
      expected_chain_id: 31337,
      environment: "local",
      unexpected: true,
    })).to.throw();

    expect(() => invocationInputSchema.parse({
      network: {
        name: "hardhat-local",
        rpc_url: "http://127.0.0.1:8545",
        expected_chain_id: 31337,
        environment: "local",
      },
      abi: ["function value() view returns (uint256)"],
      address: "not-an-address",
      method: "value",
    })).to.throw();
  });

  it("rejects non-hex deployment bytecode", () => {
    expect(() => artifactInputSchema.parse({ abi: ["constructor()"], bytecode: "bytecode" })).to.throw();
  });

  it("allows only project paths inside the configured workspace root", () => {
    const root = resolve(process.cwd(), "test");

    expect(resolveWorkspaceProjectPath(root, ".")).to.equal(root);
    expect(() => resolveWorkspaceProjectPath(root, "../outside-workspace")).to.throw("WORKSPACE_ROOT");
  });
});
