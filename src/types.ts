import type { InterfaceAbi } from "ethers";

export type NetworkEnvironment = "local" | "testnet" | "mainnet";

export interface NetworkConfig {
  name: string;
  rpcUrl: string;
  expectedChainId: number;
  environment: NetworkEnvironment;
}

export interface ProbeResult {
  networkName: string;
  reachable: boolean;
  chainId?: number;
  latestBlock?: number;
  latencyMs?: number;
  mismatch?: string;
  error?: string;
}

export interface OperationPreview {
  operationId: string;
  kind: "deploy" | "invoke";
  networkName: string;
  environment: NetworkEnvironment;
  chainId: number;
  to?: string;
  data: string;
  value: string;
  warnings: string[];
}

export interface WriteAssessment {
  connectedChainId?: number;
  simulation: { ok: boolean; result?: string; error?: string };
  gasEstimate: { available: boolean; value?: string; error?: string };
}

export interface ContractArtifact {
  abi: InterfaceAbi;
  bytecode: string;
}

export interface InvocationRequest {
  network: NetworkConfig;
  abi: InterfaceAbi;
  address: string;
  method: string;
  args?: unknown[];
  value?: string;
}

export interface DeploymentRequest {
  network: NetworkConfig;
  artifact: ContractArtifact;
  args?: unknown[];
  value?: string;
}

export interface ReviewFinding {
  ruleId: string;
  severity: "high" | "medium" | "low";
  line: number;
  title: string;
  message: string;
}

export interface ReviewReport {
  findings: ReviewFinding[];
  optimizationNotes: string[];
}
