<img src="docs/gambar/spanduk-zh.png" alt="VerityChain：只证明需要证明的" width="100%">

[Bahasa Indonesia](README.md) · [English](README.en.md) · **简体中文**

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4"><img src="docs/gambar/cuplikan-zh.webp" alt="教程视频预览，点击播放" width="290"></a>
</td>
<td valign="middle">

**[观看教程视频](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)**<br>
从 GitHub 到完成全部测试，一步一步演示。共 14 分钟，没有声音，所有说明都以文字显示在画面上。<br>
同一视频：[Bahasa Indonesia](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) · [English](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4)

机构颁发经过签名的证书，持有者决定公开哪些内容，验证方可立即得知证书是否真实有效。

**[在电脑上试用](#在电脑上运行)** · [章节](docs/tutorial/VIDEO_CHAPTERS.md) · [测试报告](docs/tutorial/TEST_REPORT.zh-CN.md)

</td>
</tr>
</table>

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
<td>在钱包中保存凭证，通过代码或二维码分享部分内容，并可随时撤回访问权。</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemeriksa.png" width="36" alt=""></td>
<td width="110"><b>验证方</b></td>
<td>无需账户即可验证代码。结果会说明哪些已证明、哪些未证明。</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pengelola.png" width="36" alt=""></td>
<td width="110"><b>平台管理员</b></td>
<td>审核和冻结颁发方，但看不到任何凭证内容。</td>
</tr>
</table>

语言根据所在地区自动选择：印尼显示**印尼语**，中国显示**中文**，其他地区显示**英语**，也可以用按钮手动切换。提供**标准**和**像素**两种风格，以及浅色和深色主题。

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda-zh.png"><img src="docs/gambar/beranda-zh.png" width="250" alt="首页"></a><br><sub>首页</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/ringkasan-zh.png"><img src="docs/gambar/ringkasan-zh.png" width="250" alt="颁发方概览"></a><br><sub>颁发方概览</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/riwayat-zh.png"><img src="docs/gambar/riwayat-zh.png" width="72" alt="手机端"></a><br><sub>手机端</sub></td>
</tr>
</table>

## 工作原理

```mermaid
flowchart LR
  A[颁发方] -->|签名| B[凭证]
  B --> C[持有者的钱包]
  C -->|选定的内容| D[验证方]
  B -->|仅指纹| E[公开日志]
  E -->|Merkle 根| F[智能合约]
  D -->|验证| E
```

姓名和成绩绝不会写入区块链，只记录日志大小及其摘要（Merkle 根）。

| 文件夹 | 内容 | 技术 |
|---|---|---|
| `web/` | 界面 | React 19、TypeScript、Vite |
| `server/` | API、规则和存储 | Node.js 24、Hono、PostgreSQL |
| `contracts/` | 智能合约 `VerityAnchor` | Solidity 0.8.28、Hardhat 3 |
| `e2e/` | 完整的浏览器测试 | Playwright |

## 在电脑上运行

需要 [Node.js](https://nodejs.org) 24 或更高版本以及 Git。开发用的数据库会自动创建。

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

`--filter=blob:none` 可减小下载量：旧版本文件只在需要时获取。

使用两个终端：

```bash
npm --prefix server run dev   # 后端，端口 8787
```

```bash
npm --prefix web run dev      # 前端，端口 5173
```

打开 http://localhost:5173 。

**确认账户：** 开发模式下邮件不会发送，而是写入 `server/data/surel/`。打开最新的文件即可获得链接。

**成为平台管理员：** 注册并确认账户，停止后端，然后运行：

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

管理员不能批准自己提交的机构，因此完整体验需要两个账户。

## 测试

所有测试都在你的电脑上运行，没有公开交易，也不使用真实资金。测试名称为印尼语。

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| 测试 | 命令 | 最近结果 |
|---|---|---|
| 后端 | `npm --prefix server test` | 55 / 55 |
| 智能合约 | `npm --prefix contracts test` | 15 / 15 |
| 本地 Hardhat 上的服务器与合约 | `npm --prefix server run test:chain` | 12 / 12 |
| 浏览器完整流程，三种语言 | `npm --prefix e2e test` | 38 / 38 |

详情、发现的错误以及尚未测试的内容见[测试报告](docs/tutorial/TEST_REPORT.zh-CN.md)。

## 项目状态

| 部分 | 状态 |
|---|---|
| 界面和后端 | 已在本地电脑上运行并测试 |
| 区块链 | 已在本地 Hardhat 测试。**尚未部署到公共网络** |
| 公开测试版 | 免费部署文件已准备好，尚未部署。参见[指南](docs/deployment/DEPLOYMENT_GUIDE.md)（印尼语） |
| 毕业证书和成绩单模板 | 尚未制作 |
| 独立安全审计和法律审查 | 尚未进行，公开使用前必须完成 |
| 许可证 | 尚未选择。可以阅读代码，但未授权重复使用或分发 |

技术文档为印尼语：[安全审计](docs/security/SECURITY_AUDIT.md)、[后端](docs/BACKEND.md)、[区块链](docs/BLOCKCHAIN.md)。
