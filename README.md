# Blockchain Smart Contract Agent

一个面向 EVM/Solidity 的智能合约开发演示项目。它的目标不是做一个完整区块链平台，而是把原始 6 个需求做成一个可以展示、可以测试、可以在已配置网络上跑通的最小闭环。

当前版本不依赖 MCP。项目通过 `workflow/SKILL.md` 描述 Agent 的工作流程，通过 Hardhat、ethers 和本地脚本完成合约开发、测试、部署预览、查询和调用。

## 主要功能

### 1. 区块链节点和网络连通性检测

- 检查 RPC 是否可访问。
- 读取 chain ID、最新区块和请求延迟。
- 对比期望 chain ID，发现网络配置错误。
- 输出时避免泄露带凭证的 RPC URL。

### 2. 智能合约代码生成、优化和 Review

- 生成或修改 Solidity 合约。
- 同步补充 Hardhat 测试。
- 给出基础 Review 结果，例如权限控制、重入风险、低级调用、`tx.origin`、`delegatecall`、`selfdestruct`、简单 gas 优化点等。
- 只做演示级 Review，不声称完成正式安全审计。

### 3. 智能合约单元测试

- 使用 Hardhat 编译和测试合约。
- 支持按测试范围运行：unit、security、review、skill、profile、integration。
- 示例合约位于 `contracts/Counter.sol`。

### 4. 链上合约部署

- 支持在已配置的 EVM 网络上部署。
- 部署前先展示预览信息，包括网络、chain ID、合约名、构造参数、value、gas 估算和风险提示。
- 用户确认同一个预览后才广播交易。

### 5. 合约状态和数据查询

- 通过 ABI 调用只读方法。
- 查询前校验合约地址、ABI、方法名和参数。
- 返回解码后的结果和区块上下文。

### 6. 合约方法调用和链上交互

- 支持在已配置的 EVM 网络上执行状态修改方法调用。
- 调用前先展示预览信息，包括目标合约、方法、参数、value、gas 估算和预期状态变化。
- 用户确认同一个预览后才广播交易。

## 项目结构

```text
contracts/                         示例 Solidity 合约
src/                               网络检测、合约操作、Review、安全校验等核心代码
test/                              Hardhat 测试
workflow/SKILL.md                  Agent 工作流程说明
copilot-profile/                   Copilot Agent profile
.env.example                       网络配置模板
hardhat.config.ts                  Hardhat 配置
```

## 快速开始

### 1. 安装依赖

```powershell
npm.cmd install
```

### 2. 创建环境配置

从 `.env.example` 复制一份 `.env`，然后按需修改网络配置。

默认本地网络示例：

```env
DEFAULT_NETWORK=hardhat_local
NETWORKS=hardhat_local

NETWORK_HARDHAT_LOCAL_NAME=hardhat-local
NETWORK_HARDHAT_LOCAL_ENVIRONMENT=local
NETWORK_HARDHAT_LOCAL_RPC_URL=http://127.0.0.1:8545
NETWORK_HARDHAT_LOCAL_EXPECTED_CHAIN_ID=31337
```

追加其他网络时，把网络 id 加到 `NETWORKS`，再补齐对应变量：

```env
NETWORKS=hardhat_local,sepolia

NETWORK_SEPOLIA_NAME=sepolia
NETWORK_SEPOLIA_ENVIRONMENT=testnet
NETWORK_SEPOLIA_RPC_URL=https://sepolia.example-rpc.invalid
NETWORK_SEPOLIA_EXPECTED_CHAIN_ID=11155111
```

如需执行写操作，配置签名私钥。不要提交真实私钥或包含真实私钥的 `.env`：

```env
SIGNER_PRIVATE_KEY=
```

### 3. 编译

```powershell
npm.cmd run build
```

### 4. 运行测试

```powershell
npm.cmd test
```

也可以按范围单独运行：

```powershell
npm.cmd run test:unit
npm.cmd run test:security
npm.cmd run test:review
npm.cmd run test:skill
npm.cmd run test:profile
npm.cmd run test:integration
```

## 演示流程

建议按下面顺序演示完整闭环：

1. 配置目标 EVM 网络 RPC。
2. 检测网络连通性和 chain ID。
3. 生成或修改一个简单 Solidity 合约。
4. 生成并运行 Hardhat 单元测试。
5. Review 合约并输出基础风险和优化建议。
6. 在已配置网络上生成部署预览。
7. 用户确认预览后部署合约。
8. 查询合约只读状态。
9. 生成写方法调用预览。
10. 用户确认预览后完成链上交互。

## Agent 使用方式

本项目的 Agent 行为由 Skill 文件定义：

```text
workflow/SKILL.md
```

如果在当前仓库中使用 Agent，让它读取并遵守这个文件即可。如果需要安装成 Codex Skill，可以把 `workflow` 文件夹复制到本机 Skill 目录，并保持 `SKILL.md` 作为入口文件。

Copilot profile 位于：

```text
copilot-profile/evm-smart-contract-engineer.md
```

它的作用是提醒 Copilot Agent 使用 `workflow/SKILL.md`，并保持在本项目的 6 个需求范围内。

## 验收标准

这个项目的验收重点是能否清楚演示原始 6 个能力：

1. 能检测链节点是否可用。
2. 能生成或修改 Solidity 合约，并给出基础 Review 和优化建议。
3. 能编译并运行 Hardhat 单元测试。
4. 能在已配置网络上生成部署预览，并在确认后部署。
5. 能查询已部署合约状态。
6. 能对写方法生成调用预览，并在确认后完成链上交互。
