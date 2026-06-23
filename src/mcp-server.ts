import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { InterfaceAbi } from "ethers";
import { z } from "zod";

import { compileAndTest, resolveWorkspaceProjectPath } from "./compiler";
import {
  artifactInputSchema,
  confirmationSchema,
  invocationInputSchema,
  networkInputSchema,
  testTargetSchema,
} from "./mcp-schemas";
import { probeNetwork } from "./network";
import {
  assessWriteOperation,
  createDeploymentPreview,
  createInvocationPreview,
  createProvider,
  executeConfirmedOperation,
  executeReadCall,
  loadTestSigner,
  verifyProviderChain,
} from "./operations";
import { reviewSolidity } from "./review";
import { redactSensitive, safeErrorMessage } from "./safety";
import type { DeploymentRequest, InvocationRequest, NetworkConfig } from "./types";

const projectPathSchema = z.string().min(1).max(4096);
const timeoutSchema = z.number().int().min(1_000).max(300_000).default(120_000);

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: "evm-smart-contract-mcp-server", version: "0.1.0" });

  server.registerTool(
    "detect_network",
    {
      title: "Detect EVM Network",
      description: "Check RPC reachability, expected chain ID, latest block, and request latency. Returns structured diagnostics without changing chain state.",
      inputSchema: { network: networkInputSchema },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ network }) => withToolError(async () => toolSuccess(await probeNetwork(toNetworkConfig(network))))
  );

  server.registerTool(
    "compile_and_test",
    {
      title: "Compile and Test Solidity Project",
      description: "Run the target project's build script followed by a selected Hardhat test suite. The project path must stay inside WORKSPACE_ROOT.",
      inputSchema: {
        project_path: projectPathSchema,
        test_target: testTargetSchema.default("all"),
        timeout_ms: timeoutSchema,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ project_path, test_target, timeout_ms }) => withToolError(async () => {
      const projectPath = resolveWorkspaceProjectPath(process.env.WORKSPACE_ROOT, project_path);
      return toolSuccess(await compileAndTest(projectPath, test_target, timeout_ms));
    })
  );

  server.registerTool(
    "deploy_contract",
    {
      title: "Preview or Deploy Contract",
      description: "Build a contract deployment transaction, simulate it, estimate gas, and return an operation ID. Broadcasting is allowed only for local/testnet after the exact operation ID is confirmed.",
      inputSchema: {
        network: networkInputSchema,
        artifact: artifactInputSchema,
        constructor_args: z.array(z.unknown()).max(64).default([]),
        value: z.string().regex(/^\d+$/).default("0"),
        mode: confirmationSchema.shape.mode,
        confirmation_id: confirmationSchema.shape.confirmation_id,
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
    },
    async ({ network, artifact, constructor_args, value, mode, confirmation_id }) => withToolError(async () => {
      const request: DeploymentRequest = {
        network: toNetworkConfig(network),
        artifact: { abi: artifact.abi as unknown as InterfaceAbi, bytecode: artifact.bytecode },
        args: constructor_args,
        value,
      };
      const preview = createDeploymentPreview(request);
      const provider = createProvider(request.network);
      const assessment = await assessWriteOperation(provider, preview);
      if (mode === "preview") {
        return toolSuccess({ preview, assessment, broadcast: false });
      }

      assertBroadcastPreflight(assessment);
      const transaction = await executeConfirmedOperation(preview, confirmation_id, loadTestSigner(request.network));
      return toolSuccess({ preview, assessment, broadcast: true, transaction_hash: transaction.hash });
    })
  );

  server.registerTool(
    "query_contract",
    {
      title: "Query Contract State",
      description: "Execute a validated view or pure ABI method through eth_call and return decoded values with the queried block number.",
      inputSchema: {
        network: networkInputSchema,
        abi: invocationInputSchema.shape.abi,
        address: invocationInputSchema.shape.address,
        method: invocationInputSchema.shape.method,
        args: invocationInputSchema.shape.args,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ network, abi, address, method, args }) => withToolError(async () => {
      const request: InvocationRequest = {
        network: toNetworkConfig(network),
        abi: abi as unknown as InterfaceAbi,
        address,
        method,
        args,
      };
      const provider = createProvider(request.network);
      const chainId = await verifyProviderChain(provider, request.network);
      const [values, blockNumber] = await Promise.all([executeReadCall(provider, request), provider.getBlockNumber()]);
      return toolSuccess({ chain_id: chainId, block_number: blockNumber, values });
    })
  );

  server.registerTool(
    "invoke_contract_method",
    {
      title: "Preview or Invoke Contract Method",
      description: "Build a state-changing ABI call, simulate it, estimate gas, and return an operation ID. Broadcasting is allowed only for local/testnet after the exact operation ID is confirmed.",
      inputSchema: {
        network: networkInputSchema,
        abi: invocationInputSchema.shape.abi,
        address: invocationInputSchema.shape.address,
        method: invocationInputSchema.shape.method,
        args: invocationInputSchema.shape.args,
        value: invocationInputSchema.shape.value,
        mode: confirmationSchema.shape.mode,
        confirmation_id: confirmationSchema.shape.confirmation_id,
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
    },
    async ({ network, abi, address, method, args, value, mode, confirmation_id }) => withToolError(async () => {
      const request: InvocationRequest = {
        network: toNetworkConfig(network),
        abi: abi as unknown as InterfaceAbi,
        address,
        method,
        args,
        value,
      };
      const preview = createInvocationPreview(request);
      const provider = createProvider(request.network);
      const assessment = await assessWriteOperation(provider, preview);
      if (mode === "preview") {
        return toolSuccess({ preview, assessment, broadcast: false });
      }

      assertBroadcastPreflight(assessment);
      const transaction = await executeConfirmedOperation(preview, confirmation_id, loadTestSigner(request.network));
      return toolSuccess({ preview, assessment, broadcast: true, transaction_hash: transaction.hash });
    })
  );

  return server;
}

function toNetworkConfig(input: z.infer<typeof networkInputSchema>): NetworkConfig {
  return {
    name: input.name,
    rpcUrl: input.rpc_url,
    expectedChainId: input.expected_chain_id,
    environment: input.environment,
  };
}

function toolSuccess(data: Record<string, unknown>) {
  const redacted = redactSensitive(data) as Record<string, unknown>;
  return {
    content: [{ type: "text" as const, text: JSON.stringify(redacted, bigintReplacer, 2) }],
    structuredContent: redacted,
  };
}

async function withToolError(operation: () => Promise<ReturnType<typeof toolSuccess>>) {
  try {
    return await operation();
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text" as const, text: `Error: ${safeErrorMessage(error)} Check the input and try again.` }],
    };
  }
}

function bigintReplacer(_key: string, value: unknown): unknown {
  return typeof value === "bigint" ? value.toString() : value;
}

function assertBroadcastPreflight(assessment: { simulation: { ok: boolean }; gasEstimate: { available: boolean } }): void {
  if (!assessment.simulation.ok || !assessment.gasEstimate.available) {
    throw new Error("Broadcast blocked: simulation and gas estimation must both succeed. Resolve the preflight failure, then request a new preview.");
  }
}

async function main(): Promise<void> {
  const server = createMcpServer();
  await server.connect(new StdioServerTransport());
  process.stderr.write("evm-smart-contract-mcp-server running over stdio\n");
}

if (require.main === module) {
  main().catch((error: unknown) => {
    process.stderr.write(`MCP server failed to start: ${safeErrorMessage(error)}\n`);
    process.exitCode = 1;
  });
}
