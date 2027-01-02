<p align="center">
  <a href="https://verity-chain.vercel.app">
    <img src="docs/gambar/spanduk-zh.png" alt="VerityChain — 只证明需要证明的内容。" width="100%">
  </a>
</p>

<h1 align="center">VerityChain</h1>

<p align="center">
  <strong>只证明需要证明的内容。</strong><br>
  可验证的数字凭证，由持有者决定公开哪些信息。
</p>

<p align="center">
  <a href="https://verity-chain.vercel.app"><img src="https://img.shields.io/badge/打开应用-VerityChain-6957D5?style=for-the-badge" alt="打开 VerityChain"></a>
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/ByteBreakerGhost-69/VerityChain/ci.yml?branch=main&label=CI&style=for-the-badge" alt="CI 状态"></a>
</p>

<p align="center">
  <a href="README.md">Bahasa Indonesia</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.zh-CN.md"><strong>简体中文</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 18">
  <img src="https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white" alt="Solidity 0.8.28">
  <img src="https://img.shields.io/badge/许可证-尚未确定-lightgrey" alt="许可证尚未确定">
</p>

---

> [!IMPORTANT]
> **开发状态：** VerityChain 仍在积极开发中。目前的公开网站使用免费套餐服务，因此可用性、配额和响应时间可能受到限制。项目尚未完成独立安全审计和法律审查。请勿使用本项目颁发真实学历证书或其他具有法律效力的文件。

## 目录

- [关于 VerityChain](#关于-veritychain)
- [演示与截图](#演示与截图)
- [主要功能](#主要功能)
- [工作原理](#工作原理)
- [技术栈与项目结构](#技术栈与项目结构)
- [在本地运行](#在本地运行)
- [测试](#测试)
- [安全与隐私](#安全与隐私)
- [项目状态与限制](#项目状态与限制)
- [文档](#文档)

## 关于 VerityChain

VerityChain 是一个数字凭证平台，帮助机构颁发经过数字签名的凭证。凭证持有者可以自主选择要公开的信息，验证方无需创建账户即可检查凭证的真实性和状态。

项目围绕三个原则构建：

| 原则 | 含义 |
|---|---|
| **隐私优先设计** | 持有者自行决定向验证方公开哪些信息。 |
| **可验证性** | 验证方可以检查凭证证明及其状态。 |
| **可检查的记录** | 基于 Merkle 结构的透明日志有助于检测记录是否发生变化。 |

## 演示与截图

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">
    <img src="docs/gambar/cuplikan-tur.webp" alt="VerityChain 产品导览预览 — 点击打开视频" width="82%">
  </a>
</p>

<p align="center">
  <strong><a href="https://verity-chain.vercel.app">打开应用</a></strong> ·
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">观看产品导览（3 分 26 秒）</a> ·
  <a href="docs/media/veritychain-product-walkthrough.srt">查看导览字幕（SRT）</a>
</p>

产品导览没有音频，说明文字显示在画面中；目前画面文字为印尼语。

### 界面展示

<table>
  <tr>
    <td align="center" width="25%">
      <a href="docs/gambar/beranda-zh.png"><img src="docs/gambar/beranda-zh.png" alt="首页" width="100%"></a>
      <sub><strong>首页</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/ringkasan-zh.png"><img src="docs/gambar/ringkasan-zh.png" alt="颁发方概览" width="100%"></a>
      <sub><strong>颁发方概览</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/periksa-zh.png"><img src="docs/gambar/periksa-zh.png" alt="凭证验证" width="100%"></a>
      <sub><strong>凭证验证</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/riwayat-zh.png"><img src="docs/gambar/riwayat-zh.png" alt="手机端 VerityChain" width="72%"></a>
      <sub><strong>手机端</strong></sub>
    </td>
  </tr>
</table>

所有截图均来自实际运行的应用，并使用示例数据。界面提供 **标准** 和 **像素** 两种视觉风格，每种都支持浅色和深色主题。应用支持印尼语、英语和简体中文。初始语言根据用户所在地区及浏览器语言选择；切换语言无需重新加载页面。

### 视频教程

- **简体中文：** [从 GitHub 获取项目并运行完整测试](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4) — 约 14 分钟。
- **Bahasa Indonesia：** [印尼语视频教程](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4)。
- **English：** [英语视频教程](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4)。

## 主要功能

### 四种角色，一个工作流程

<table>
  <tr>
    <td width="64" align="center"><img src="docs/gambar/ikon-penerbit.png" width="44" alt="颁发方图标"></td>
    <td>
      **颁发方**<br>
      创建模板，颁发、暂停和吊销凭证；管理成员、密钥和审计记录。
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemegang.png" width="44" alt="持有者图标"></td>
    <td>
      **持有者**<br>
      在钱包中保存凭证，通过代码或二维码分享选定信息，撤回访问权限，并使用自己的设备生成实时证明。
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemeriksa.png" width="44" alt="验证方图标"></td>
    <td>
      **验证方**<br>
      无需账户即可检查代码或请求实时证明。验证结果会说明哪些内容已得到证明、哪些尚未得到证明。
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pengelola.png" width="44" alt="平台管理员图标"></td>
    <td>
      **平台管理员**<br>
      审核和冻结颁发方，但无法查看凭证内容。
    </td>
  </tr>
</table>

### 功能状态一览

| 功能 | 状态 |
|---|---|
| 颁发、选择性分享、验证、暂停和吊销凭证 | ✅ 已实现并测试 |
| 与持有者设备绑定的实时证明（SD-JWT+KB） | ✅ 已实现并测试 |
| 两步验证、个人数据下载和隐私政策 | ✅ 已实现并测试；法律文本尚未经过法律专业人士审查 |
| 通过 OpenID4VCI 向其他钱包发送凭证 | 🧪 已使用第三方库测试；默认关闭 |
| 带 Merkle 证明（RFC 6962）的透明日志和审计记录 | ✅ 已实现并测试 |
| 将 Merkle 根记录到区块链 | 🧪 实验性功能；目前仅在本地 Hardhat 环境测试 |
| 学历证书和成绩单的数字副本 | ✅ 已提供；仅作为官方文件的[补充](docs/features/IJAZAH_DAN_TRANSKRIP.md)，不能替代原件（印尼语） |
| 上传学历证书或成绩单文件 | 不提供；原因请参阅 [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md)（印尼语） |

## 工作原理

主要流程连接颁发方、持有者和验证方。持有者没有选择公开的信息不会被披露。

```mermaid
flowchart LR
  A["颁发方"] -->|声明内容| B["数字签名"]
  B -->|凭证| C["持有者的钱包"]
  C --> D["选择要公开的内容"]
  D --> E["设备绑定证明"]
  E -->|代码或二维码| F["验证方"]
  F -->|检查状态| G["有效、已暂停或已吊销"]
  B -->|仅保存指纹| H["Merkle 透明日志"]
  F -->|验证证明| H
  H -.->|Merkle 根| I["可选区块链"]
```

**隐私边界：** 凭证中的姓名和成绩不会写入日志或区块链。日志只保存指纹；如果启用区块链锚定，链上只接收日志大小和 Merkle 根。

## 技术栈与项目结构

| 目录 | 职责 | 主要技术 |
|---|---|---|
| `web/` | 用户界面 | React 19、TypeScript 7、Vite 8 |
| `server/` | API、应用规则和数据存储 | Node.js 24、Hono 5、PostgreSQL |
| `contracts/` | `VerityAnchor` 智能合约 | Solidity 0.8.28、Hardhat 3 |
| `e2e/` | 浏览器端端到端测试 | Playwright、axe-core |

## 在本地运行

### 环境要求

- [Node.js](https://nodejs.org) 24 或更高版本。
- Git。

开发数据库会自动创建。请在终端中执行以下步骤。

### 1. 克隆仓库并安装依赖

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

### 2. 启动后端

打开第一个终端：

```bash
npm --prefix server run dev
```

后端运行在 `8787` 端口。

### 3. 启动前端

打开第二个终端：

```bash
npm --prefix web run dev
```

前端运行在 `5173` 端口。使用浏览器打开 **http://localhost:5173**。

### 开发环境中的账户确认

在开发模式下，邮件不会发送到互联网。账户确认链接会写入 `server/data/surel/`。打开该目录中最新的文件即可获取链接。

### 授予账户平台管理员权限

先注册并确认账户。停止后端，然后运行：

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

管理员不能批准自己提交的机构申请。要完整测试审批流程，请使用两个不同的账户。

<details>
  <summary><strong>故障排查</strong></summary>

  | 问题 | 建议处理方式 |
  |---|---|
  | 开发数据库正在使用 | 确认其他后端进程已停止，然后重试。 |
  | 页面可以打开，但无法登录或验证 | 确认第一个终端中的后端正在运行。 |
  | 8787 或 5173 端口已被占用 | 停止占用该端口的程序，然后重新启动对应服务。 |
  | 浏览器测试找不到 Chromium | 运行 `npm --prefix e2e run browser`，或通过 `UJI_CHANNEL=msedge` 或 `UJI_CHANNEL=chrome` 使用已安装的浏览器。 |

</details>

## 测试

本地测试不需要在公共区块链上发送交易，也不需要真实资金。

### 主要测试命令

```bash
npm --prefix contracts ci
npm --prefix contracts run build
npm --prefix e2e ci
npm --prefix e2e run browser
npm --prefix web run build
```

### 自动化检查

GitHub Actions 会在多个层面运行检查：

- 后端测试和类型检查。
- PostgreSQL 18、备份和恢复。
- 智能合约及本地区块链集成。
- 界面构建和浏览器端端到端测试。
- 使用生产环境配置运行 Docker Compose。
- 依赖项审计、容器镜像扫描、SBOM 生成和密钥扫描。

请查看 [CI 工作流](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml) 获取最新结果，并查看[测试结果](docs/testing/TEST_RESULTS.md)了解详细记录和已知测试限制（印尼语）。

## 安全与隐私

- 凭证内容使用 AES-256-GCM 加密后存储在数据库中。
- 密码以 scrypt 哈希形式保存。
- 验证方只能收到持有者主动公开的声明；其他声明保持隐藏。
- VerityChain 不会向用户索要助记词、私钥、PIN 码或一次性验证码。

> [!WARNING]
> **尚未完成独立安全审计。** 现有检查属于内部评估，不能替代独立第三方审计。在安全审计和法律审查完成之前，请勿将 VerityChain 用于真实学历证书或其他具有法律效力的文件。

安全文档：
- [内部安全审查](docs/security/SECURITY_AUDIT.md)（印尼语）
- [威胁模型](docs/security/THREAT_MODEL.md)（印尼语）
- [密码学审查](docs/security/CRYPTOGRAPHY_REVIEW.md)（印尼语）
- [安全问题登记表](docs/security/ISSUE_REGISTER.md)（印尼语）

## 项目状态与限制

| 范围 | 当前状态 |
|---|---|
| 界面和后端 | 正常运行并已测试 |
| 公开网站 | [verity-chain.vercel.app](https://verity-chain.vercel.app) — 使用免费托管套餐；首次请求可能较慢 |
| 公开测试版注册 | 已开放；确认邮件通过 Brevo 发送。如未收到，请检查垃圾邮件文件夹 |
| 区块链 | 已在本地 Hardhat 环境测试；尚未部署到公共网络 |
| 支持/捐赠 | 已关闭 |
| 独立审计和法律审查 | 尚未完成；真实使用前必须完成 |
| 许可证 | 尚未选择。源代码可以公开阅读，但尚未授予再利用或重新分发的权限 |

## 文档

| 主题 | 资源 |
|---|---|
| 架构与设计 | [后端](docs/BACKEND.md) · [区块链](docs/BLOCKCHAIN.md) · [PRD 对照](docs/PRD_TRACEABILITY.md) |
| 产品决策 | [学历文件上传决策](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md)（印尼语） |
| 安全 | [内部审查](docs/security/SECURITY_AUDIT.md) · [问题登记表](docs/security/ISSUE_REGISTER.md) · [依赖项审计](docs/security/DEPENDENCY_AUDIT.md) |
| 部署与运维 | [部署指南](docs/deployment/DEPLOYMENT_GUIDE.md) · [环境变量](docs/deployment/ENVIRONMENT_VARIABLES.md) · [备份与恢复](docs/deployment/BACKUP_AND_RECOVERY.md) |
| 测试 | [测试结果](docs/testing/TEST_RESULTS.md) · [测试策略](docs/testing/TEST_STRATEGY.md) · [中文教程报告](docs/tutorial/TEST_REPORT.zh-CN.md) |
| 其他 | [视频章节](docs/tutorial/VIDEO_CHAPTERS.md) · [联系方式](docs/features/CONTACT_AND_CONNECT.md) · [支持](docs/features/DONATION_SYSTEM.md) |

目前大部分项目文档仍以印尼语编写。

---

<p align="center">
  <strong>VerityChain</strong><br>
  <sub>只证明需要证明的内容。</sub><br>
  <a href="https://verity-chain.vercel.app">打开应用</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/issues">报告问题</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions">查看 CI</a>
</p>
