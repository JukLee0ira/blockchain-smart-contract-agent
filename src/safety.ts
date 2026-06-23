import { createHash } from "node:crypto";

import type { NetworkConfig, OperationPreview } from "./types";

const SENSITIVE_KEY = /private|mnemonic|secret|password|authorization|api[_-]?key/i;
const PRIVATE_KEY_VALUE = /0x[a-fA-F0-9]{64}\b/g;
const MNEMONIC_VALUE = /\b(?:[a-z]+\s+){11,23}[a-z]+\b/gi;
const URL_CREDENTIALS = /\bhttps?:\/\/[^\s/@:]+:[^\s/@]+@[^\s]+/gi;
const URL_SECRET_QUERY = /([?&](?:api[_-]?key|token|secret|key)=)[^&\s]+/gi;

export class SafetyError extends Error {}

export function assertWriteAllowed(network: NetworkConfig): void {
  if (network.environment === "mainnet") {
    throw new SafetyError("Mainnet transactions are not supported by this agent.");
  }
}

export function createOperationId(preview: Omit<OperationPreview, "operationId">): string {
  const canonicalPayload = JSON.stringify({
    kind: preview.kind,
    networkName: preview.networkName,
    environment: preview.environment,
    chainId: preview.chainId,
    to: preview.to ?? null,
    data: preview.data,
    value: preview.value,
  });

  return createHash("sha256").update(canonicalPayload).digest("hex").slice(0, 24);
}

export function assertConfirmation(preview: OperationPreview, confirmationId: string | undefined): void {
  if (!confirmationId) {
    throw new SafetyError("Explicit confirmation is required before broadcasting a transaction.");
  }

  if (confirmationId !== preview.operationId) {
    throw new SafetyError("Confirmation ID does not match the transaction preview.");
  }
}

export function redactSensitive(value: unknown): unknown {
  if (typeof value === "string") {
    return value
      .replace(PRIVATE_KEY_VALUE, "[REDACTED_PRIVATE_KEY]")
      .replace(MNEMONIC_VALUE, "[REDACTED_MNEMONIC]")
      .replace(URL_CREDENTIALS, "[REDACTED_RPC_CREDENTIALS]")
      .replace(URL_SECRET_QUERY, "$1[REDACTED]");
  }

  if (Array.isArray(value)) {
    return value.map(redactSensitive);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        SENSITIVE_KEY.test(key) ? "[REDACTED]" : redactSensitive(entry),
      ])
    );
  }

  return value;
}

export function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return String(redactSensitive(message));
}
