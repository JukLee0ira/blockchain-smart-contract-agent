import "dotenv/config";

import type { NetworkConfig } from "./types";

interface EnvironmentSource {
  [key: string]: string | undefined;
}

export interface ConfiguredNetwork {
  id: string;
  config: NetworkConfig;
}

export interface NetworkRegistry {
  defaultNetwork?: string;
  networks: ConfiguredNetwork[];
}

export function loadNetworkFromEnvironment(environment = process.env): NetworkConfig {
  const registry = loadNetworkRegistryFromEnvironment(environment);
  const selected = registry.defaultNetwork ?? registry.networks[0]?.id;
  if (!selected) {
    throw new Error("No configured network is available.");
  }

  return getNetworkFromRegistry(registry, selected);
}

export function loadNetworkByName(name: string, environment = process.env): NetworkConfig {
  return getNetworkFromRegistry(loadNetworkRegistryFromEnvironment(environment), name);
}

export function loadNetworkRegistryFromEnvironment(environment: EnvironmentSource = process.env): NetworkRegistry {
  const configuredIds = parseCsv(environment.NETWORKS);

  if (configuredIds.length === 0) {
    if (!hasLegacyNetworkEnvironment(environment)) {
      throw new Error("NETWORKS is required unless legacy NETWORK_NAME/RPC_URL/EXPECTED_CHAIN_ID/NETWORK_ENVIRONMENT are set.");
    }

    const legacy = loadLegacyNetworkFromEnvironment(environment);
    return {
      defaultNetwork: environment.DEFAULT_NETWORK ?? legacy.name,
      networks: [{ id: legacy.name, config: legacy }],
    };
  }

  const networks = configuredIds.map((id) => loadNetworkEntry(environment, id));
  return {
    defaultNetwork: environment.DEFAULT_NETWORK ?? networks[0]?.id,
    networks,
  };
}

function loadLegacyNetworkFromEnvironment(environment: EnvironmentSource): NetworkConfig {
  const name = requireValue(environment.NETWORK_NAME, "NETWORK_NAME");
  const rpcUrl = requireValue(environment.RPC_URL, "RPC_URL");
  const expectedChainId = Number(requireValue(environment.EXPECTED_CHAIN_ID, "EXPECTED_CHAIN_ID"));
  const networkEnvironment = requireValue(environment.NETWORK_ENVIRONMENT, "NETWORK_ENVIRONMENT");

  return createNetworkConfig(name, rpcUrl, expectedChainId, networkEnvironment, "EXPECTED_CHAIN_ID", "NETWORK_ENVIRONMENT");
}

function loadNetworkEntry(environment: EnvironmentSource, id: string): ConfiguredNetwork {
  const token = toEnvironmentToken(id);
  const prefix = `NETWORK_${token}_`;
  const name = environment[`${prefix}NAME`] ?? id;
  const rpcUrl = requireValue(environment[`${prefix}RPC_URL`], `${prefix}RPC_URL`);
  const expectedChainIdVariable = `${prefix}EXPECTED_CHAIN_ID`;
  const expectedChainId = Number(requireValue(environment[expectedChainIdVariable], expectedChainIdVariable));
  const environmentVariable = `${prefix}ENVIRONMENT`;
  const networkEnvironment = requireValue(environment[environmentVariable], environmentVariable);

  return {
    id,
    config: createNetworkConfig(name, rpcUrl, expectedChainId, networkEnvironment, expectedChainIdVariable, environmentVariable),
  };
}

function createNetworkConfig(
  name: string,
  rpcUrl: string,
  expectedChainId: number,
  networkEnvironment: string,
  chainIdVariable: string,
  environmentVariable: string
): NetworkConfig {
  if (!Number.isSafeInteger(expectedChainId) || expectedChainId < 0) {
    throw new Error(`${chainIdVariable} must be a non-negative integer.`);
  }
  if (!isNetworkEnvironment(networkEnvironment)) {
    throw new Error(`${environmentVariable} must be local, testnet, or mainnet.`);
  }

  return { name, rpcUrl, expectedChainId, environment: networkEnvironment };
}

function getNetworkFromRegistry(registry: NetworkRegistry, name: string): NetworkConfig {
  const requested = normalizeNetworkName(name);
  const match = registry.networks.find((network) =>
    normalizeNetworkName(network.id) === requested || normalizeNetworkName(network.config.name) === requested
  );

  if (!match) {
    const available = registry.networks.map((network) => network.id).join(", ");
    throw new Error(`Configured network ${name} was not found. Available networks: ${available || "none"}.`);
  }

  return match.config;
}

function requireValue(value: string | undefined, variable: string): string {
  if (!value) {
    throw new Error(`${variable} is required.`);
  }
  return value;
}

function parseCsv(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function toEnvironmentToken(value: string): string {
  const token = value.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase();
  if (!token) {
    throw new Error("Network id must contain at least one letter or number.");
  }
  return token;
}

function normalizeNetworkName(value: string): string {
  return toEnvironmentToken(value);
}

function hasLegacyNetworkEnvironment(environment: EnvironmentSource): boolean {
  return Boolean(environment.NETWORK_NAME || environment.RPC_URL || environment.EXPECTED_CHAIN_ID || environment.NETWORK_ENVIRONMENT);
}

function isNetworkEnvironment(value: string): value is NetworkConfig["environment"] {
  return value === "local" || value === "testnet" || value === "mainnet";
}
