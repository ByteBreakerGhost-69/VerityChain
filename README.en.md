<img src="docs/gambar/logo.png" alt="" width="56" align="left">

# VerityChain

[Bahasa Indonesia](README.md) · **English** · [简体中文](README.zh-CN.md)

**Digital credentials anyone can check, without revealing data nobody asked for.**

<table>
<tr>
<td width="330" valign="top">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4"><img src="docs/gambar/cuplikan-en.webp" alt="Tutorial video preview. Click to play" width="320"></a>
</td>
<td valign="top">

**[Watch the tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4)**

From GitHub to finished tests, step by step, with English subtitles. No voice-over yet.

Also in [Indonesian](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4) and [Chinese](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4) · [Chapters](docs/tutorial/VIDEO_CHAPTERS.md)

</td>
</tr>
</table>

Organizations issue signed certificates. Owners choose which parts to show. Verifiers see right away whether a certificate is genuine and still valid.

[Features](#features) · [How it works](#how-it-works) · [Run it](#run-it-on-your-computer) · [Tests](#tests) · [Status](#project-status)

## Features

| For | What they can do |
|---|---|
| **Issuers** | Design templates, then issue, suspend, and revoke credentials. Manage members, keys, and the audit trail |
| **Holders** | Keep credentials in a wallet, share part of them with a code or QR, and withdraw access at any time |
| **Verifiers** | Check a code without an account. The result explains what is proven and what isn't |
| **Operators** | Review and freeze issuers without seeing any credential's contents |

The app speaks Indonesian, English, and Chinese, in two styles (**Smooth** and **Pixel**) with light and dark themes.

<table>
<tr>
<td align="center"><a href="docs/gambar/beranda-en.png"><img src="docs/gambar/beranda-en.png" width="230" alt="Home page"></a><br><sub>Home</sub></td>
<td align="center"><a href="docs/gambar/ringkasan-en.png"><img src="docs/gambar/ringkasan-en.png" width="230" alt="Issuer overview"></a><br><sub>Issuer overview</sub></td>
<td align="center"><a href="docs/gambar/riwayat-en.png"><img src="docs/gambar/riwayat-en.png" width="66" alt="Credential history on a phone"></a><br><sub>On a phone</sub></td>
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
| Backend | `npm --prefix server test` | 30 of 30 |
| Smart contract | `npm --prefix contracts test` | 12 of 12 |
| Server and contract on local Hardhat | `npm --prefix server run test:chain` | 12 of 12 |
| Full flow in a browser, three languages | `npm --prefix e2e test` | 27 of 27 |

See the [test report](docs/tutorial/TEST_REPORT.en.md) for details, mistakes found, and what hasn't been tested.

## Project status

| Part | Status |
|---|---|
| Interface and backend | Running and tested on a local computer |
| Blockchain | Tested on local Hardhat. **Not deployed to a public network** |
| Diploma and transcript templates | Not made yet |
| Independent security audit and legal review | Not done, and required before public use |

Technical documents are in Indonesian: [backend](docs/BACKEND.md), [blockchain](docs/BLOCKCHAIN.md).
