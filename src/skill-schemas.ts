import { z } from "zod";

export const inlineNetworkInputSchema = z.object({
  name: z.string().min(1).max(80),
  rpc_url: z.string().url().max(2048),
  expected_chain_id: z.number().int().nonnegative(),
  environment: z.enum(["local", "testnet", "mainnet"]),
}).strict();

export const configuredNetworkReferenceSchema = z.object({
  name: z.string().min(1).max(80),
}).strict();

export const networkInputSchema = z.union([inlineNetworkInputSchema, configuredNetworkReferenceSchema]);

const abiEntrySchema = z.union([z.string().max(20_000), z.record(z.unknown())]);

export const artifactInputSchema = z.object({
  abi: z.array(abiEntrySchema).min(1).max(500),
  bytecode: z.string().regex(/^0x[0-9a-fA-F]+$/, "bytecode must be hexadecimal").max(500_000),
}).strict();

export const invocationInputSchema = z.object({
  network: networkInputSchema,
  abi: z.array(abiEntrySchema).min(1).max(500),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "address must be a 20-byte hexadecimal address"),
  method: z.string().min(1).max(256),
  args: z.array(z.unknown()).max(64).default([]),
  value: z.string().regex(/^\d+$/, "value must be a decimal integer string").default("0"),
}).strict();

export const confirmationSchema = z.object({
  mode: z.enum(["preview", "broadcast"]).default("preview"),
  confirmation_id: z.string().regex(/^[a-fA-F0-9]{24}$/).optional(),
}).strict();

export const testTargetSchema = z.enum(["all", "unit", "security", "review", "skill", "profile", "integration"]);
