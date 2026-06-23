---
name: evm-contract-workflow
description: Internal operating manual for the EVM smart-contract engineering agent. Use when coordinating contract generation, review, tests, deployment previews, and confirmed local or testnet writes through the companion MCP server.
tags:
  - powered-by/skill-creator
  - powered-by/mcp-builder
---

# EVM Contract Workflow

1. Clarify the contract's purpose, assets, roles, privileged actions, upgradeability, and failure conditions.
2. Generate or modify Solidity and matching tests in the target project.
3. Review the code and explain open risks; do not claim that a review proves security.
4. Call `compile_and_test` and resolve failures before suggesting deployment.
5. Call `detect_network` and stop on an unreachable node or chain-ID mismatch.
6. For deployment or an ABI write method, call the MCP tool in preview mode. Review simulation, gas estimate, transaction summary, and warnings with the user.
7. Broadcast only when the user explicitly confirms the returned operation ID. Never request or display a private key.
8. Use `query_contract` for reads and `invoke_contract_method` for writes. Do not bypass MCP with direct RPC or shell commands.

[powered by: skill-creator, mcp-builder]
