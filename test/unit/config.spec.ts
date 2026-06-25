import { expect } from "chai";

import { loadNetworkByName, loadNetworkFromEnvironment, loadNetworkRegistryFromEnvironment } from "../../src/config";

describe("environment network config", () => {
  it("loads the default network from an appendable NETWORKS list", () => {
    const environment = {
      DEFAULT_NETWORK: "sepolia",
      NETWORKS: "hardhat_local,sepolia",
      NETWORK_HARDHAT_LOCAL_NAME: "hardhat-local",
      NETWORK_HARDHAT_LOCAL_ENVIRONMENT: "local",
      NETWORK_HARDHAT_LOCAL_RPC_URL: "http://127.0.0.1:8545",
      NETWORK_HARDHAT_LOCAL_EXPECTED_CHAIN_ID: "31337",
      NETWORK_SEPOLIA_NAME: "sepolia",
      NETWORK_SEPOLIA_ENVIRONMENT: "testnet",
      NETWORK_SEPOLIA_RPC_URL: "https://sepolia.example-rpc.invalid",
      NETWORK_SEPOLIA_EXPECTED_CHAIN_ID: "11155111",
    };

    const registry = loadNetworkRegistryFromEnvironment(environment);
    const defaultNetwork = loadNetworkFromEnvironment(environment);
    const localNetwork = loadNetworkByName("hardhat-local", environment);

    expect(registry.networks.map((network) => network.id)).to.deep.equal(["hardhat_local", "sepolia"]);
    expect(defaultNetwork).to.include({ name: "sepolia", expectedChainId: 11155111, environment: "testnet" });
    expect(localNetwork).to.include({ name: "hardhat-local", expectedChainId: 31337, environment: "local" });
  });

  it("keeps the legacy single-network environment shape working", () => {
    const network = loadNetworkFromEnvironment({
      NETWORK_NAME: "hardhat-local",
      NETWORK_ENVIRONMENT: "local",
      RPC_URL: "http://127.0.0.1:8545",
      EXPECTED_CHAIN_ID: "31337",
    });

    expect(network).to.include({ name: "hardhat-local", expectedChainId: 31337, environment: "local" });
  });

  it("requires complete values for every appended network", () => {
    expect(() => loadNetworkRegistryFromEnvironment({
      NETWORKS: "sepolia",
      NETWORK_SEPOLIA_ENVIRONMENT: "testnet",
      NETWORK_SEPOLIA_EXPECTED_CHAIN_ID: "11155111",
    })).to.throw("NETWORK_SEPOLIA_RPC_URL is required");
  });
});
