<img src="docs/gambar/spanduk-en.png" alt="VerityChain: Prove only what matters" width="100%">

[Bahasa Indonesia](README.md) · **English** · [简体中文](README.zh-CN.md)

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4"><img src="docs/gambar/cuplikan-en.webp" alt="Tutorial video preview. Click to play" width="290"></a>
</td>
<td valign="middle">

**[Watch the tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4)**<br>
From GitHub to finished tests, step by step. 15 minutes, no audio: every explanation is written on screen.<br>
Same video: [Bahasa Indonesia](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) · [简体中文](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)

Organizations issue signed certificates. Owners choose which parts to show. Verifiers see right away whether a certificate is genuine and still valid.

**[Try it on your computer](#run-it-on-your-computer)** · [Chapters](docs/tutorial/VIDEO_CHAPTERS.md) · [Test report](docs/tutorial/TEST_REPORT.en.md)

</td>
</tr>
</table>

## Features

<table>
<tr>
<td width="52"><img src="docs/gambar/ikon-penerbit.png" width="36" alt=""></td>
<td width="110"><b>Issuers</b></td>
<td>Design templates, then issue, suspend, and revoke credentials. Manage members, keys, and the audit trail.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemegang.png" width="36" alt=""></td>
<td width="110"><b>Holders</b></td>
<td>Keep credentials in a wallet, share part of them with a code or QR, and withdraw access at any time.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemeriksa.png" width="36" alt=""></td>
<td width="110"><b>Verifiers</b></td>
<td>Check a code without an account. The result explains what is proven and what isn't.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pengelola.png" width="36" alt=""></td>
<td width="110"><b>Operators</b></td>
<td>Review and freeze issuers without seeing any credential's contents.</td>
</tr>
</table>

The language follows your location: **Indonesian** in Indonesia, **Chinese** in China, and **English** everywhere else. A button switches it by hand. There are two styles, **Smooth** and **Pixel**, with light and dark themes.

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda-en.png"><img src="docs/gambar/beranda-en.png" width="250" alt="Home"></a><br><sub>Home</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/ringkasan-en.png"><img src="docs/gambar/ringkasan-en.png" width="250" alt="Issuer overview"></a><br><sub>Issuer overview</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/riwayat-en.png"><img src="docs/gambar/riwayat-en.png" width="72" alt="On a phone"></a><br><sub>On a phone</sub></td>
</tr>
</table>

## How it works

```mermaid
flowchart LR
  A[Issuer] -->|signature| B[Credential]
  B --> C[Holder's wallet]
  C -->|chosen parts| D[Verifier]
  B -->|fingerprint only| E[Open log]
  E -->|Merkle root| F[Smart contract]
  D -->|checks| E
```

Names and grades never reach the blockchain. Only the log size and its summary (the Merkle root) are recorded.

| Folder | Contents | Technology |
|---|---|---|
| `web/` | Interface | React 19, TypeScript, Vite |
| `server/` | API, rules, and storage | Node.js 24, Hono, PostgreSQL |
| `contracts/` | The `VerityAnchor` smart contract | Solidity 0.8.28, Hardhat 3 |
| `e2e/` | Full browser tests | Playwright |

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer and Git. A development database is created automatically.

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

`--filter=blob:none` keeps the download small: older file versions are fetched only when needed.

Use two terminals:

```bash
npm --prefix server run dev   # backend, port 8787
```

```bash
npm --prefix web run dev      # frontend, port 5173
```

Open http://localhost:5173.

**Confirming an account.** In development, emails are written to `server/data/surel/` instead of being sent. Open the newest file to get the link.

**Becoming an operator.** Sign up and confirm an account, stop the backend, then:

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

Operators can't approve an organization they submitted, so use two accounts to try the whole flow.

## Tests

Every test runs on your computer, with no public transactions and no real money. Test names are in Indonesian.

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| Test | Command | Last result |
|---|---|---|
| Backend | `npm --prefix server test` | 55 of 55 |
| Smart contract | `npm --prefix contracts test` | 15 of 15 |
| Server and contract on local Hardhat | `npm --prefix server run test:chain` | 12 of 12 |
| Full flow in a browser, three languages | `npm --prefix e2e test` | 38 of 38 |

See the [test report](docs/tutorial/TEST_REPORT.en.md) for details, mistakes found, and what hasn't been tested.

## Project status

| Part | Status |
|---|---|
| Interface and backend | Running and tested on a local computer |
| Blockchain | Tested on local Hardhat. **Not deployed to a public network** |
| Public beta | Free deployment files are ready, not deployed yet. See the [guide](docs/deployment/DEPLOYMENT_GUIDE.md) (Indonesian) |
| Diploma and transcript templates | Not made yet |
| Independent security audit and legal review | Not done, and required before public use |
| License | Not chosen yet. You can read this code, but there is no permission to reuse or redistribute it |

Technical documents are in Indonesian: [security audit](docs/security/SECURITY_AUDIT.md), [backend](docs/BACKEND.md), [blockchain](docs/BLOCKCHAIN.md).
