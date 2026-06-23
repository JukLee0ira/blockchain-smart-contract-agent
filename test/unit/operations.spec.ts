import { expect } from "chai";

import { createInvocationPreview, prepareReadCall } from "../../src/operations";
import type { InvocationRequest, NetworkConfig } from "../../src/types";

const network: NetworkConfig = {
  name: "local-fixture",
  rpcUrl: "http://127.0.0.1:8545",
  expectedChainId: 31337,
  environment: "local",
};

const abi = [
  "function value() view returns (uint256)",
  "function setValue(uint256 newValue)",
];

const baseRequest: InvocationRequest = {
  network,
  abi,
  address: "0x0000000000000000000000000000000000000001",
  method: "setValue",
  args: [7],
};

describe("operation preparation", () => {
  it("creates a deterministic preview for a state-changing ABI method", () => {
    const first = createInvocationPreview(baseRequest);
    const second = createInvocationPreview(baseRequest);

    expect(first.operationId).to.equal(second.operationId);
    expect(first).to.include({ kind: "invoke", chainId: 31337, value: "0" });
    expect(first.data).to.match(/^0x/);
  });

  it("rejects invalid contract addresses", () => {
    expect(() => createInvocationPreview({ ...baseRequest, address: "not-an-address" })).to.throw("Contract address is invalid");
  });

  it("rejects attempts to invoke a read-only method", () => {
    expect(() => createInvocationPreview({ ...baseRequest, method: "value" })).to.throw("read-only");
  });

  it("prepares ABI-validated read calls", () => {
    const prepared = prepareReadCall({ ...baseRequest, method: "value", args: [] });

    expect(prepared.address).to.equal(baseRequest.address);
    expect(prepared.data).to.match(/^0x/);
  });

  it("rejects a write method on the query path", () => {
    expect(() => prepareReadCall(baseRequest)).to.throw("changes state");
  });
});
