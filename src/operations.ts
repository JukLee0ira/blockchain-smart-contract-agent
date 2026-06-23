import {
  Interface,
  JsonRpcProvider,
  Wallet,
  concat,
  getAddress,
  isAddress,
  type Provider,
  type Signer,
  type TransactionResponse,
  type FunctionFragment,
} from "ethers";

import { assertConfirmation, assertWriteAllowed, createOperationId, SafetyError } from "./safety";
import type {
  DeploymentRequest,
  InvocationRequest,
  NetworkConfig,
  OperationPreview,
  WriteAssessment,
} from "./types";

export interface PreparedReadCall {
  address: string;
  data: string;
  contractInterface: Interface;
  method: string;
}

export function createInvocationPreview(request: InvocationRequest): OperationPreview {
  const { contractInterface, functionFragment, address, data } = prepareInvocation(request);
  void contractInterface;

  if (functionFragment.stateMutability === "view" || functionFragment.stateMutability === "pure") {
    throw new SafetyError(`Method ${request.method} is read-only; use query instead.`);
  }
  assertWriteAllowed(request.network);

  const previewWithoutId = {
    kind: "invoke" as const,
    networkName: request.network.name,
    environment: request.network.environment,
    chainId: request.network.expectedChainId,
    to: address,
    data,
    value: request.value ?? "0",
    warnings: ["Gas estimation is not performed until the receiving environment explicitly requests it."],
  };

  return { ...previewWithoutId, operationId: createOperationId(previewWithoutId) };
}

export function createDeploymentPreview(request: DeploymentRequest): OperationPreview {
  assertWriteAllowed(request.network);
  if (!/^0x[0-9a-fA-F]+$/.test(request.artifact.bytecode) || request.artifact.bytecode === "0x") {
    throw new SafetyError("Deployment artifact must contain non-empty hexadecimal bytecode.");
  }

  const contractInterface = new Interface(request.artifact.abi);
  const data = concat([request.artifact.bytecode, contractInterface.encodeDeploy(request.args ?? [])]);
  const previewWithoutId = {
    kind: "deploy" as const,
    networkName: request.network.name,
    environment: request.network.environment,
    chainId: request.network.expectedChainId,
    data,
    value: request.value ?? "0",
    warnings: ["Deployment bytecode and constructor arguments are bound to this confirmation ID."],
  };

  return { ...previewWithoutId, operationId: createOperationId(previewWithoutId) };
}

export function prepareReadCall(request: InvocationRequest): PreparedReadCall {
  const { contractInterface, functionFragment, address, data } = prepareInvocation(request);
  if (functionFragment.stateMutability !== "view" && functionFragment.stateMutability !== "pure") {
    throw new SafetyError(`Method ${request.method} changes state; create and confirm an invocation preview instead.`);
  }

  return { address, data, contractInterface, method: functionFragment.format("sighash") };
}

export async function executeReadCall(provider: Provider, request: InvocationRequest): Promise<unknown[]> {
  const prepared = prepareReadCall(request);
  const result = await provider.call({ to: prepared.address, data: prepared.data });
  return Array.from(prepared.contractInterface.decodeFunctionResult(prepared.method, result));
}

export async function verifyProviderChain(provider: Provider, network: NetworkConfig): Promise<number> {
  const connectedNetwork = await provider.getNetwork();
  const connectedChainId = Number(connectedNetwork.chainId);
  if (connectedChainId !== network.expectedChainId) {
    throw new SafetyError(`Connected chain ID ${connectedChainId} does not match expected chain ID ${network.expectedChainId}.`);
  }
  return connectedChainId;
}

export async function executeConfirmedOperation(
  preview: OperationPreview,
  confirmationId: string | undefined,
  signer: Signer
): Promise<TransactionResponse> {
  assertConfirmation(preview, confirmationId);
  if (preview.environment === "mainnet") {
    throw new SafetyError("Mainnet transactions are not supported by this agent.");
  }
  if (!signer.provider) {
    throw new SafetyError("A signer connected to the configured network is required.");
  }
  const connectedNetwork = await signer.provider.getNetwork();
  if (Number(connectedNetwork.chainId) !== preview.chainId) {
    throw new SafetyError(`Connected chain ID ${connectedNetwork.chainId} does not match preview chain ID ${preview.chainId}.`);
  }

  return signer.sendTransaction({
    to: preview.to,
    data: preview.data,
    value: BigInt(preview.value),
  });
}

export function loadTestSigner(network: NetworkConfig, privateKey = process.env.TESTNET_PRIVATE_KEY): Wallet {
  assertWriteAllowed(network);
  if (!privateKey || !/^0x[0-9a-fA-F]{64}$/.test(privateKey)) {
    throw new SafetyError("TESTNET_PRIVATE_KEY must be a valid test-only private key before a confirmed write.");
  }

  return new Wallet(privateKey, new JsonRpcProvider(network.rpcUrl));
}

export function createProvider(network: NetworkConfig): JsonRpcProvider {
  return new JsonRpcProvider(network.rpcUrl);
}

export async function assessWriteOperation(provider: Provider, preview: OperationPreview): Promise<WriteAssessment> {
  const connectedNetwork = await provider.getNetwork();
  if (Number(connectedNetwork.chainId) !== preview.chainId) {
    throw new SafetyError(`Connected chain ID ${connectedNetwork.chainId} does not match preview chain ID ${preview.chainId}.`);
  }

  const transaction = {
    to: preview.to,
    data: preview.data,
    value: BigInt(preview.value),
  };
  const [simulation, gasEstimate] = await Promise.allSettled([
    provider.call(transaction),
    provider.estimateGas(transaction),
  ]);

  return {
    connectedChainId: Number(connectedNetwork.chainId),
    simulation: simulation.status === "fulfilled"
      ? { ok: true, result: simulation.value }
      : { ok: false, error: safeOperationError(simulation.reason) },
    gasEstimate: gasEstimate.status === "fulfilled"
      ? { available: true, value: gasEstimate.value.toString() }
      : { available: false, error: safeOperationError(gasEstimate.reason) },
  };
}

function prepareInvocation(request: InvocationRequest): {
  contractInterface: Interface;
  functionFragment: FunctionFragment;
  address: string;
  data: string;
} {
  if (!isAddress(request.address)) {
    throw new SafetyError("Contract address is invalid.");
  }

  const contractInterface = new Interface(request.abi);
  const functionFragment = contractInterface.getFunction(request.method);
  if (!functionFragment) {
    throw new SafetyError(`ABI does not define method ${request.method}.`);
  }

  return {
    contractInterface,
    functionFragment,
    address: getAddress(request.address),
    data: contractInterface.encodeFunctionData(functionFragment, request.args ?? []),
  };
}

function safeOperationError(error: unknown): string {
  return error instanceof Error ? error.message : "Operation assessment failed.";
}
