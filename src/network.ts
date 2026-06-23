import type { NetworkConfig, ProbeResult } from "./types";
import { safeErrorMessage } from "./safety";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

interface JsonRpcResponse {
  result?: string;
  error?: { message?: string };
}

export async function probeNetwork(network: NetworkConfig, fetchImpl: FetchLike = fetch): Promise<ProbeResult> {
  const startedAt = Date.now();

  try {
    const chainId = await requestHexQuantity(network.rpcUrl, "eth_chainId", fetchImpl);
    const latestBlock = await requestHexQuantity(network.rpcUrl, "eth_blockNumber", fetchImpl);
    const mismatch = chainId === network.expectedChainId
      ? undefined
      : `Expected chain ID ${network.expectedChainId}, received ${chainId}.`;

    return {
      networkName: network.name,
      reachable: true,
      chainId,
      latestBlock,
      latencyMs: Date.now() - startedAt,
      mismatch,
    };
  } catch (error) {
    return {
      networkName: network.name,
      reachable: false,
      error: safeErrorMessage(error),
    };
  }
}

async function requestHexQuantity(rpcUrl: string, method: string, fetchImpl: FetchLike): Promise<number> {
  const response = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }),
  });

  if (!response.ok) {
    throw new Error(`RPC request failed with HTTP ${response.status}.`);
  }

  const payload = (await response.json()) as JsonRpcResponse;
  if (payload.error) {
    throw new Error(payload.error.message ?? "RPC returned an error.");
  }
  if (!payload.result || !/^0x[0-9a-f]+$/i.test(payload.result)) {
    throw new Error(`RPC returned an invalid ${method} value.`);
  }

  return Number.parseInt(payload.result, 16);
}
