import { expect } from "chai";

import { createDeploymentPreview, createInvocationPreview } from "../../src/operations";
import { assertConfirmation, redactSensitive } from "../../src/safety";
import type { InvocationRequest, NetworkConfig } from "../../src/types";

const localNetwork: NetworkConfig = {
  name: "local-fixture",
  rpcUrl: "http://127.0.0.1:8545",
  expectedChainId: 31337,
  environment: "local",
};

const request: InvocationRequest = {
  network: localNetwork,
  abi: ["function setValue(uint256)"],
  address: "0x0000000000000000000000000000000000000001",
  method: "setValue",
  args: [1],
};

describe("write safety", () => {
  it("requires an exact confirmation ID", () => {
    const preview = createInvocationPreview(request);

    expect(() => assertConfirmation(preview, undefined)).to.throw("Explicit confirmation is required");
    expect(() => assertConfirmation(preview, "incorrect-id")).to.throw("does not match");
    expect(() => assertConfirmation(preview, preview.operationId)).not.to.throw();
  });

  it("rejects mainnet write previews", () => {
    const mainnetRequest = { ...request, network: { ...localNetwork, environment: "mainnet" as const } };

    expect(() => createInvocationPreview(mainnetRequest)).to.throw("Mainnet transactions are not supported");
    expect(() => createDeploymentPreview({
      network: mainnetRequest.network,
      artifact: { abi: ["constructor()"], bytecode: "0x60006000" },
    })).to.throw("Mainnet transactions are not supported");
  });

  it("redacts private keys, mnemonics, and sensitive object fields", () => {
    const secret = "0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const value = redactSensitive({ privateKey: secret, message: `key=${secret}`, mnemonic: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about" });

    expect(JSON.stringify(value)).not.to.contain(secret);
    expect(JSON.stringify(value)).to.contain("[REDACTED]");
  });

  it("redacts credentials embedded in RPC URLs", () => {
    const value = redactSensitive("https://user:password@rpc.example/path?api_key=secret-value");

    expect(String(value)).not.to.contain("password");
    expect(String(value)).not.to.contain("secret-value");
  });
});
