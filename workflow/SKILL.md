---
name: evm-contract-workflow
description: "Skill workflow for a constrained EVM smart-contract demo covering only six requirements: blockchain node/network connectivity detection, Solidity contract generation and optimization review, Hardhat unit testing, configured-network deployment, contract status/data query, and confirmed configured-network method invocation. Use when MCP is unavailable and the agent must execute the workflow with ordinary repo files, Hardhat, ethers, and shell commands."
---

# EVM Contract Workflow

Use this skill as the source of truth. Do not require an MCP server or MCP client. Keep the work limited to the six original requirements and avoid turning the demo into a wallet, explorer, monitoring platform, audit platform, multi-chain asset system, or production operations console.

## 1. Network Connectivity Detection

- Inspect the target network config before any chain-facing task.
- Prefer the appendable `.env` shape: `NETWORKS=hardhat_local,sepolia`, plus `NETWORK_<ID>_NAME`, `NETWORK_<ID>_RPC_URL`, `NETWORK_<ID>_EXPECTED_CHAIN_ID`, and `NETWORK_<ID>_ENVIRONMENT`.
- Check RPC reachability with a minimal JSON-RPC request such as `eth_chainId` and `eth_blockNumber`.
- Report only network name, expected chain ID, actual chain ID, latest block, latency, and mismatch/error.
- Redact credential-bearing RPC URLs in all output.

## 2. Contract Generation, Optimization, Review

- Generate or modify only Solidity/EVM contracts, ABI interaction code, and matching tests.
- Ask only for missing essentials: contract purpose, key state variables, main methods, and expected events.
- Review for practical demo risks: access control, reentrancy-sensitive external calls, unchecked low-level calls, `tx.origin`, `delegatecall`, `selfdestruct`, simple gas trade-offs, and obvious correctness issues.
- Present review output as findings and optimization notes, not as a full security audit.

## 3. Smart Contract Unit Testing

- Add or update Hardhat unit tests with the contract change.
- Run the narrowest relevant test first, then broader tests when the change affects shared behavior.
- Use repo scripts such as `npm.cmd run build`, `npm.cmd run test:unit`, or `npm.cmd test` when dependencies are installed.
- Do not call code demo-ready until compilation and the relevant tests pass.

## 4. Configured-Network Deployment

- Deploy only to networks explicitly configured in the project environment.
- Prefer an existing Hardhat deployment script. If none exists and deployment is required, create the smallest target-project script needed for the demo.
- Before broadcasting, show a deployment preview: network, chain ID, contract name, constructor args, value, estimated gas if available, and risks.
- Broadcast only after the user explicitly confirms that exact preview.

## 5. Contract Status and Data Query

- Use read-only ABI calls for status/data queries.
- Validate contract address, ABI, method name, and arguments before calling.
- Return decoded values and block context when available.
- Keep query scripts temporary or clearly scoped unless the user asks to keep them.

## 6. Method Invocation and On-chain Interaction

- Use state-changing ABI calls only on explicitly configured networks.
- Build a preview first: network, chain ID, target contract, method, arguments, value, estimated gas if available, and expected state change.
- Broadcast only after the user explicitly confirms that exact preview.
- Never request, print, log, or commit private keys, mnemonics, API keys, or credential-bearing RPC URLs.

## Operating Rule

For any task, map the user request to one or more of the six sections above. If the request does not fit those sections, say it is outside the current demo scope and keep the implementation narrow.
