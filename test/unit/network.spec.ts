import { expect } from "chai";

import { probeNetwork } from "../../src/network";
import type { NetworkConfig } from "../../src/types";

const network: NetworkConfig = {
  name: "local-fixture",
  rpcUrl: "http://127.0.0.1:8545",
  expectedChainId: 31337,
  environment: "local",
};

describe("probeNetwork", () => {
  it("reports a reachable node with matching chain ID", async () => {
    const results = ["0x7a69", "0x2a"];
    const fetchImpl = async () => new Response(JSON.stringify({ result: results.shift() }), { status: 200 });

    const result = await probeNetwork(network, fetchImpl);

    expect(result).to.include({ reachable: true, chainId: 31337, latestBlock: 42 });
    expect(result.mismatch).to.equal(undefined);
  });

  it("reports a chain mismatch without hiding connectivity", async () => {
    const results = ["0x1", "0x2a"];
    const fetchImpl = async () => new Response(JSON.stringify({ result: results.shift() }), { status: 200 });

    const result = await probeNetwork(network, fetchImpl);

    expect(result.reachable).to.equal(true);
    expect(result.mismatch).to.contain("Expected chain ID 31337");
  });

  it("returns a safe failure result when the RPC is unavailable", async () => {
    const fetchImpl = async () => {
      throw new Error("connection refused");
    };

    const result = await probeNetwork(network, fetchImpl);

    expect(result).to.deep.include({ networkName: "local-fixture", reachable: false, error: "connection refused" });
    expect(result.error).not.to.contain(network.rpcUrl);
  });
});
