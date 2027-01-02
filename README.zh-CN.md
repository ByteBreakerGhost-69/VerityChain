<img src="docs/gambar/spanduk-zh.png" alt="VerityChain — 只证明需要证明的内容。" width="100%">

[Bahasa Indonesia](README.md) · [English](README.en.md) · **简体中文**

[![CI 状态](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml)

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4"><img src="docs/gambar/cuplikan-tur.webp" alt="产品导览预览，点击播放" width="290"></a>
</td>
<td valign="middle">

机构颁发经过签名的数字凭证，持有者决定公开哪些内容，验证方无需账户即可立即得知凭证是否真实有效。

**[在线体验](https://verity-chain.vercel.app)** · **[观看产品导览](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4)**<br>
3 分 26 秒，没有声音，画面文字为印尼语。[MP4 文件](docs/media/veritychain-product-walkthrough.mp4) · [SRT 字幕](docs/media/veritychain-product-walkthrough.srt)

[教程：在电脑上运行](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)<br>
共 14 分钟，从 GitHub 到完成全部测试。使用旧版界面录制，步骤相同。<br>
其他语言: [Bahasa Indonesia](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) · [English](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4)

[在电脑上运行](#在电脑上运行) · [工作原理](#工作原理) · [安全](#安全与隐私) · [文档](#文档)

</td>
</tr>
</table>

## 界面

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda-zh.png"><img src="docs/gambar/beranda-zh.png" width="240" alt="首页"></a><br><sub>首页</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/ringkasan-zh.png"><img src="docs/gambar/ringkasan-zh.png" width="240" alt="颁发方概览"></a><br><sub>颁发方概览</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/periksa-zh.png"><img src="docs/gambar/periksa-zh.png" width="240" alt="验证已吊销的凭证"></a><br><sub>验证已吊销的凭证</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/riwayat-zh.png"><img src="docs/gambar/riwayat-zh.png" width="80" alt="手机端"></a><br><sub>手机端</sub></td>
</tr>
</table>

所有图片都来自实际运行的应用，使用示例数据。

提供**标准**和**像素**两种风格，均有浅色和深色主题。界面完整支持**印尼语、英语和简体中文**。初始语言先看所在地区，再看浏览器语言。切换语言即时生效，无需重新加载页面。

## 功能

<table>
<tr>
<td width="52"><img src="docs/gambar/ikon-penerbit.png" width="36" alt=""></td>
<td width="110"><b>颁发方</b></td>
<td>设计模板，颁发、暂停和吊销凭证，管理成员、密钥和审计记录。</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemegang.png" width="36" alt=""></td>
<td width="110"><b>持有者</b></td>
<td>在钱包中保存凭证，通过代码或二维码分享部分内容，随时撤回访问权，或直接用自己的设备证明。</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemeriksa.png" width="36" alt=""></td>
<td width="110"><b>验证方</b></td>
<td>无需账户即可验证代码或请求实时证明。结果会说明哪些已证明、哪些未证明。</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pengelola.png" width="36" alt=""></td>
<td width="110"><b>平台管理员</b></td>
<td>审核和冻结颁发方，但看不到任何凭证内容。</td>
</tr>
</table>

| 能力 | 状态 |
|---|---|
| 颁发、部分分享、验证、暂停、吊销 | 已完成并测试 |
| 绑定持有者设备的实时证明（SD-JWT+KB） | 已完成并测试 |
| 两步验证、个人数据下载和隐私政策 | 已完成并经过测试，法律文本尚未经律师审阅 |
| 通过 OpenID4VCI 发送到其他钱包 | 已用第三方库测试，默认关闭 |
| 带 Merkle 证明的公开日志（RFC 6962）和审计记录 | 已完成并测试 |
| 将 Merkle 根记录到区块链 | 实验性，仅在本地 Hardhat 测试 |
| 毕业证书和成绩单的数字副本（高校与中小学） | 已完成并经过测试。仅作为官方文件的[补充](docs/features/IJAZAH_DAN_TRANSKRIP.md)，不能替代原件（印尼语） |
| 上传证书或成绩单文件 | 不提供。原因见 [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md)（印尼语） |

## 工作原理

```mermaid
flowchart LR
  A["颁发方"] -->|声明内容| B["数字签名"]
  B -->|凭证| C["持有者的钱包"]
  C --> D["选择要公开的内容"] --> E["绑定设备的证明"]
  E -->|代码或二维码| F["验证方"]
  F -->|查询状态| G["状态：有效、已暂停、已吊销"]
  B -->|仅指纹| H["公开日志，Merkle 树"]
  F -->|检查 Merkle 证明| H
  H -.->|Merkle 根| I["区块链，可选"]
```

姓名和成绩绝不会写入日志或区块链。日志只保存指纹，区块链只接收日志大小和 Merkle 根。

| 文件夹 | 内容 | 技术 |
|---|---|---|
| `web/` | 界面 | React 19、TypeScript 7、Vite 8 |
| `server/` | API、规则和存储 | Node.js 24、Hono 5、PostgreSQL |
| `contracts/` | 智能合约 `VerityAnchor` | Solidity 0.8.28、Hardhat 3 |
| `e2e/` | 完整的浏览器测试 | Playwright、axe-core |

## 在电脑上运行

需要 [Node.js](https://nodejs.org) 24 或更高版本以及 Git。开发用的数据库会自动创建。

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

然后使用两个终端：

```bash
npm --prefix server run dev   # 后端，端口 8787
```

```bash
npm --prefix web run dev      # 前端，端口 5173
```

打开 http://localhost:5173 。

**确认账户：** 开发模式下邮件不会发送，而是写入 `server/data/surel/`。打开最新的文件即可获得链接。

**成为平台管理员：** 注册并确认账户，停止后端，然后运行以下命令。管理员不能批准自己提交的机构，因此完整体验需要两个账户。

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

<details>
<summary><b>遇到问题时</b></summary>

- **“Database pengembangan sedang dipakai”（开发数据库正在使用）** — 后端仍在运行。先停止后端，再重新运行命令。
- **页面能打开，但无法登录或验证** — 后端没有启动。请在另一个终端运行第一条命令。
- **端口 8787 或 5173 已被占用** — 关闭占用端口的程序，然后重新启动。
- **浏览器测试找不到 Chromium** — 运行 `npm --prefix e2e run browser`，或用 `UJI_CHANNEL=msedge` 或 `UJI_CHANNEL=chrome` 使用已安装的浏览器。

</details>

## 测试

所有测试都在你的电脑上运行，没有公开交易，也不使用真实资金。测试名称为印尼语。

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| 测试 | 命令 | 最近结果 |
|---|---|---|
| 后端 | `npm --prefix server test` | 59 / 59 |
| 智能合约 | `npm --prefix contracts test` | 15 / 15 |
| 本地 Hardhat 上的服务器与合约 | `npm --prefix server run test:chain` | 12 / 12 |
| 浏览器完整流程，三种语言 | `npm --prefix e2e test` | 48 / 48 |

CI 还会在 PostgreSQL 18 上运行后端测试，并检查备份恢复、Docker、Slither、npm 漏洞和密钥泄露。详情和尚未测试的内容见[测试结果](docs/testing/TEST_RESULTS.md)（印尼语）。

## 安全与隐私

- 凭证内容在数据库中加密保存（AES-256-GCM），密码以 scrypt 哈希保存。
- 验证方只会收到持有者公开的声明，其他内容保持隐藏。
- 本网站绝不会索要助记词、私钥、PIN 码或验证码。
- **尚未进行独立安全审计。** 在审计和法律审查完成之前，请勿用于真实的学历证书。

参见[内部审查](docs/security/SECURITY_AUDIT.md)、[威胁模型](docs/security/THREAT_MODEL.md)和[密码学审查](docs/security/CRYPTOGRAPHY_REVIEW.md)（印尼语）。

## 项目状态

| 部分 | 状态 |
|---|---|
| 界面和后端 | 可运行，已测试 |
| 公开测试版 | 已在 https://verity-chain.vercel.app 开放。使用免费托管，首次请求可能较慢 |
| 公开测试版的注册 | 已开放。确认邮件通过 Brevo 发送，请同时查看垃圾邮件文件夹 |
| 区块链 | 已在本地 Hardhat 测试。**尚未部署到公共网络** |
| 支持（捐款） | 关闭 |
| 独立审计和法律审查 | 尚未进行，公开使用前必须完成 |
| 许可证 | 尚未选择。可以阅读代码，但目前没有授权再次使用或分发 |

## 文档

- **设计:** [后端](docs/BACKEND.md) · [文件上传决策](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) · [区块链](docs/BLOCKCHAIN.md) · [需求对照](docs/PRD_TRACEABILITY.md)
- **安全:** [内部审计](docs/security/SECURITY_AUDIT.md) · [问题清单](docs/security/ISSUE_REGISTER.md) · [依赖](docs/security/DEPENDENCY_AUDIT.md)
- **部署:** [指南](docs/deployment/DEPLOYMENT_GUIDE.md) · [变量](docs/deployment/ENVIRONMENT_VARIABLES.md) · [备份](docs/deployment/BACKUP_AND_RECOVERY.md)
- **测试:** [结果](docs/testing/TEST_RESULTS.md) · [策略](docs/testing/TEST_STRATEGY.md) · [中文教程报告](docs/tutorial/TEST_REPORT.zh-CN.md)
- **其他:** [视频章节](docs/tutorial/VIDEO_CHAPTERS.md) · [联系方式](docs/features/CONTACT_AND_CONNECT.md) · [支持](docs/features/DONATION_SYSTEM.md)

大部分文档为印尼语。
