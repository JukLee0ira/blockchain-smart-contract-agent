import type { NetworkConfig } from "./types";

export function loadNetworkFromEnvironment(environment = process.env): NetworkConfig {
  const name = requireValue(environment.NETWORK_NAME, "NETWORK_NAME");
  const rpcUrl = requireValue(environment.RPC_URL, "RPC_URL");
  const expectedChainId = Number(requireValue(environment.EXPECTED_CHAIN_ID, "EXPECTED_CHAIN_ID"));
  const networkEnvironment = requireValue(environment.NETWORK_ENVIRONMENT, "NETWORK_ENVIRONMENT");

  if (!Number.isSafeInteger(expectedChainId) || expectedChainId < 0) {
    throw new Error("EXPECTED_CHAIN_ID must be a non-negative integer.");
  }
  if (!isNetworkEnvironment(networkEnvironment)) {
    throw new Error("NETWORK_ENVIRONMENT must be local, testnet, or mainnet.");
  }

  return { name, rpcUrl, expectedChainId, environment: networkEnvironment };
}

function requireValue(value: string | undefined, variable: string): string {
  if (!value) {
    throw new Error(`${variable} is required.`);
  }
  return value;
}

function isNetworkEnvironment(value: string): value is NetworkConfig["environment"] {
  return value === "local" || value === "testnet" || value === "mainnet";
}
