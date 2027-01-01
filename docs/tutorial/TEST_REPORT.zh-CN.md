# 测试报告

[Bahasa Indonesia](TEST_REPORT.md) · [English](TEST_REPORT.en.md) · **简体中文**

2027 年 1 月 1 日，在 Ubuntu 26.04.1（WSL 2）和 Node.js 24.24.0 上运行。

## 概要

| 测试 | 命令 | 结果 |
|---|---|---|
| 后端类型检查 | `npm --prefix server run check` | 通过 |
| 后端 | `npm --prefix server test` | 通过，30 / 30 |
| 前端类型、翻译和构建 | `npm --prefix web run build` | 通过，所有句子均有三种语言 |
| 智能合约 | `npm --prefix contracts test` | 通过，12 / 12 |
| 本地 Hardhat 上的服务器与合约 | `npm --prefix server run test:chain` | 通过，12 / 12 |
| 浏览器完整流程 | `npm --prefix e2e test` | 通过，28 / 28 |
| 部署到公共网络 Base Sepolia | 未运行 | **受阻**：尚无测试用 ETH |

## 发现的错误

| 错误 | 状态 |
|---|---|
| 离开页面后立即返回，地址已变但画面没有更新 | 已修复，并增加专门测试 |
| 区块时间滞后时，历史记录先显示“已写入区块链”，再显示“已写入日志” | 已修复，并增加专门测试 |
| 增加语言按钮后，小屏手机的顶栏过宽 | 已修复，三种语言均在 320 至 1366 像素下检查 |

## 使用的网络

区块链测试使用 `127.0.0.1` 上的 Hardhat，链 ID 为 31337。没有真实资金，也没有公开交易。这些结果**不能**证明合约已部署到 Base Sepolia。

## 已知警告

安装 `contracts` 时会报告 3 个高危漏洞。它们来自 Hardhat 使用的旧版 zod。Hardhat 只用于构建和测试，不属于服务器。自动修复会降低 Hardhat 版本，因此未执行。

## 尚未测试

- Base Sepolia 和真正的 MetaMask。
- 真实手机。手机尺寸仅在浏览器中模拟。
- 本轮未测试 Safari 和 Firefox。
- 独立安全审计。
- 毕业证书和成绩单模板，因为尚未制作。
- 翻译尚未经母语人士审校。
