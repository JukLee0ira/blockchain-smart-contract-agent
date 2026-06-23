import { expect } from "chai";
import { artifacts, ethers } from "hardhat";

import {
  createDeploymentPreview,
  createInvocationPreview,
  executeConfirmedOperation,
  executeReadCall,
} from "../../src/operations";
import type { NetworkConfig } from "../../src/types";

const localNetwork: NetworkConfig = {
  name: "hardhat-local",
  rpcUrl: "http://127.0.0.1:8545",
  expectedChainId: 31337,
  environment: "local",
};

describe("Counter integration", () => {
  it("deploys a fixture, queries state, and executes a confirmed mutation", async () => {
    const [owner] = await ethers.getSigners();
    const artifact = await artifacts.readArtifact("Counter");

    const deploymentPreview = createDeploymentPreview({
      network: localNetwork,
      artifact,
      args: [3],
    });
    const deploymentTx = await executeConfirmedOperation(deploymentPreview, deploymentPreview.operationId, owner);
    const deploymentReceipt = await deploymentTx.wait();
    const contractAddress = deploymentReceipt?.contractAddress;
    expect(contractAddress).to.be.properAddress;

    const queryRequest = {
      network: localNetwork,
      abi: artifact.abi,
      address: contractAddress!,
      method: "value",
      args: [],
    };
    expect(await executeReadCall(ethers.provider, queryRequest)).to.deep.equal([3n]);

    const invocationPreview = createInvocationPreview({ ...queryRequest, method: "setValue", args: [9] });
    const mutationTx = await executeConfirmedOperation(invocationPreview, invocationPreview.operationId, owner);
    await mutationTx.wait();

    expect(await executeReadCall(ethers.provider, queryRequest)).to.deep.equal([9n]);
  });
});
