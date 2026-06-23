---
tags:
  - powered-by/skill-creator
  - powered-by/mcp-builder
---

# Blockchain Smart Contract Agent Toolkit

This directory contains the complete **Custom Agent + MCP** package: a GitHub Copilot profile, an internal workflow manual, an MCP stdio server, and a self-contained Hardhat test suite. It does not contain a private key, RPC credential, or a default live-network target.

## Transfer to a test environment

1. Copy this entire directory into the target repository.
2. Copy `copilot-profile/evm-smart-contract-engineer.md` to the target repository path `.github/agents/evm-smart-contract-engineer.md`. GitHub Copilot discovers custom agents only from that destination.
3. Create `.env` from `.env.example` and use a disposable local/testnet account only.
4. Install dependencies with `npm.cmd install`.
5. Run `npm.cmd run build` and `npm.cmd test` in the isolated test environment.
6. Configure the target client to start `node <package-path>/dist/mcp-server.js` as `evm-smart-contract-mcp-server`, passing `WORKSPACE_ROOT` and only test-only network variables.

Example MCP client configuration (replace the placeholder path):

```json
{
  "mcpServers": {
    "evm-smart-contract-mcp-server": {
      "command": "node",
      "args": ["C:/path/to/blockchain-smart-contract-agent/dist/mcp-server.js"],
      "env": {
        "WORKSPACE_ROOT": "C:/path/to/test-workspace"
      }
    }
  }
}
```

Do not run a deployment or a state-changing invocation until the corresponding preview operation ID has been explicitly confirmed. The toolkit rejects `mainnet` configurations.

## MCP tools

```text
detect_network
compile_and_test
deploy_contract
query_contract
invoke_contract_method
```

All MCP inputs use runtime Zod validation. `NETWORK_ENVIRONMENT` must be `local` or `testnet` for a write operation. `TESTNET_PRIVATE_KEY` is read only by a confirmed MCP broadcast and is redacted from all structured output. `compile_and_test` rejects paths outside `WORKSPACE_ROOT`.

## Test coverage

The test folders are intentionally separate so a receiving environment can run narrow suites:

- `test/unit`: RPC behaviour, chain validation, ABI/address checks, and method classification.
- `test/security`: confirmation binding, mainnet rejection, and credential redaction.
- `test/review`: deterministic Solidity review rules.
- `test/mcp`: MCP input schemas and workspace-boundary validation.
- `test/profile`: custom-agent contract and safety requirements.
- `test/integration`: local Hardhat deploy, query, and confirmed state mutation.

[powered by: skill-creator, mcp-builder]
