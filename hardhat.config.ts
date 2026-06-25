import "@nomicfoundation/hardhat-toolbox";
import { HardhatUserConfig } from "hardhat/config";

import { loadNetworkRegistryFromEnvironment } from "./src/config";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.26",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: loadConfiguredHardhatNetworks(),
};

export default config;

function loadConfiguredHardhatNetworks(): NonNullable<HardhatUserConfig["networks"]> {
  try {
    const registry = loadNetworkRegistryFromEnvironment();
    const signerPrivateKey = process.env.SIGNER_PRIVATE_KEY;
    const accounts = signerPrivateKey && /^0x[0-9a-fA-F]{64}$/.test(signerPrivateKey) ? [signerPrivateKey] : undefined;

    return Object.fromEntries(
      registry.networks
        .filter((network) => network.config.environment !== "mainnet")
        .map((network) => [
          network.config.name,
          {
            url: network.config.rpcUrl,
            chainId: network.config.expectedChainId,
            ...(accounts ? { accounts } : {}),
          },
        ])
    );
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("NETWORKS is required")) {
      return {};
    }
    throw error;
  }
}
