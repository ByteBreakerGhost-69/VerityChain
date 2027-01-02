<img src="docs/gambar/spanduk-en.png" alt="VerityChain — Prove Only What Matters." width="100%">

[Bahasa Indonesia](README.md) · **English** · [简体中文](README.zh-CN.md)

[![CI status](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml)

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4"><img src="docs/gambar/cuplikan-tur.webp" alt="Product tour preview. Click to play" width="290"></a>
</td>
<td valign="middle">

Organizations issue signed digital credentials. Owners choose which parts to show. Verifiers see right away whether a credential is genuine and still valid, with no account needed.

**[Open Public Beta](https://verity-chain.vercel.app)** · **[Watch the product tour](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4)**<br>
3 minutes 26 seconds, no audio. On-screen text is in Indonesian. [MP4 file](docs/media/veritychain-product-walkthrough.mp4) · [SRT subtitles](docs/media/veritychain-product-walkthrough.srt)

[Tutorial: run it on your computer](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4)<br>
15 minutes, from GitHub to finished tests. Recorded with the previous design; the steps are the same.<br>
In other languages: [Bahasa Indonesia](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) · [简体中文](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)

[Run it locally](#run-it-on-your-computer) · [How it works](#how-it-works) · [Security](#security-and-privacy) · [Documentation](#documentation)

</td>
</tr>
</table>

## Screens

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda-en.png"><img src="docs/gambar/beranda-en.png" width="240" alt="Home"></a><br><sub>Home</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/ringkasan-en.png"><img src="docs/gambar/ringkasan-en.png" width="240" alt="Issuer overview"></a><br><sub>Issuer overview</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/periksa-en.png"><img src="docs/gambar/periksa-en.png" width="240" alt="Checking a revoked credential"></a><br><sub>Checking a revoked credential</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/riwayat-en.png"><img src="docs/gambar/riwayat-en.png" width="80" alt="On a phone"></a><br><sub>On a phone</sub></td>
</tr>
</table>

Every image comes from the running app, with sample data.

There are two styles, **Smooth** and **Pixel**, each in light and dark. The interface is complete in **Indonesian, English, and Simplified Chinese**. It starts with your location, then your browser language. Switching happens in place, without reloading the page.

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
<td>Keep credentials in a wallet, share chosen parts by code or QR, withdraw access at any time, or prove live from their own device.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemeriksa.png" width="36" alt=""></td>
<td width="110"><b>Verifiers</b></td>
<td>Check a code or ask for live proof, without an account. Results explain what is proven and what is not.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pengelola.png" width="36" alt=""></td>
<td width="110"><b>Operators</b></td>
<td>Review and freeze issuers without being able to see what credentials contain.</td>
</tr>
</table>

| Capability | State |
|---|---|
| Issue, share in part, verify, suspend, revoke | Built and tested |
| Live proof bound to the holder's device (SD-JWT+KB) | Built and tested |
| Two-step verification, personal data download, and privacy policy | Built and tested. The legal text has not been reviewed by a lawyer |
| Send to other wallets through OpenID4VCI | Tested with a third-party library, off by default |
| Open log with Merkle proofs (RFC 6962) and an audit trail | Built and tested |
| Recording Merkle roots on a blockchain | Experimental, tested on local Hardhat only |
| Digital copies of diplomas and transcripts, for universities and schools | Built and tested. They [accompany](docs/features/IJAZAH_DAN_TRANSKRIP.md) the official document and do not replace it (Indonesian) |
| Uploading diploma or transcript files | Not available. See [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) for the reasons (Indonesian) |

## How it works

```mermaid
flowchart LR
  A["Issuer"] -->|claims| B["Digital signature"]
  B -->|credential| C["Holder's wallet"]
  C --> D["Choose what to reveal"] --> E["Proof bound to the device"]
  E -->|code or QR| F["Verifier"]
  F -->|checks status| G["Status: active, suspended, revoked"]
  B -->|fingerprint only| H["Open log, Merkle tree"]
  F -->|checks Merkle proof| H
  H -.->|Merkle root| I["Blockchain, optional"]
```

Names and grades never reach the log or the blockchain. The log holds fingerprints only, and the blockchain receives only the log size and its Merkle root.

| Folder | Contents | Technology |
|---|---|---|
| `web/` | Interface | React 19, TypeScript 7, Vite 8 |
| `server/` | API, rules, and storage | Node.js 24, Hono 5, PostgreSQL |
| `contracts/` | The `VerityAnchor` smart contract | Solidity 0.8.28, Hardhat 3 |
| `e2e/` | Full browser tests | Playwright, axe-core |

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer and Git. A development database is created automatically.

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

Then use two terminals:

```bash
npm --prefix server run dev   # backend, port 8787
```

```bash
npm --prefix web run dev      # frontend, port 5173
```

Open http://localhost:5173.

**Confirming an account.** In development, emails are written to `server/data/surel/` instead of being sent. Open the newest file to get the link.

**Becoming an operator.** Sign up and confirm an account, stop the backend, then run this command. Operators can't approve an organization they submitted, so use two accounts to try the whole flow.

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

<details>
<summary><b>If something fails</b></summary>

- **"Database pengembangan sedang dipakai" (the development database is in use)** — The backend is still running. Stop it, then run the command again.
- **The page opens, but you can't sign in or verify** — The backend isn't running. Start the first command in another terminal.
- **Port 8787 or 5173 is taken** — Close the program that uses it, then start again.
- **Browser tests can't find Chromium** — Run `npm --prefix e2e run browser`, or use an installed browser with `UJI_CHANNEL=msedge` or `UJI_CHANNEL=chrome`.

</details>

## Tests

Every test runs on your computer, with no public transactions and no real money. Test names are in Indonesian.

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| Test | Command | Last result |
|---|---|---|
| Backend | `npm --prefix server test` | 59 of 59 |
| Smart contract | `npm --prefix contracts test` | 15 of 15 |
| Server and contract on local Hardhat | `npm --prefix server run test:chain` | 12 of 12 |
| Full flow in a browser, three languages | `npm --prefix e2e test` | 48 of 48 |

CI also runs the backend on PostgreSQL 18, backup recovery, Docker, Slither, npm vulnerability checks, and a secret scan. Details and what hasn't been tested are in the [test results](docs/testing/TEST_RESULTS.md) (Indonesian).

## Security and privacy

- Credential contents are encrypted in the database (AES-256-GCM), and passwords are stored as scrypt hashes.
- Verifiers receive only the claims the holder opens. Everything else stays closed.
- This site never asks for a recovery phrase, private key, PIN, or one-time code.
- **No independent security audit has been done.** Don't use it for real diplomas until an audit and a legal review are complete.

See the [internal review](docs/security/SECURITY_AUDIT.md), [threat model](docs/security/THREAT_MODEL.md), and [cryptography review](docs/security/CRYPTOGRAPHY_REVIEW.md) (Indonesian).

## Project status

| Part | Status |
|---|---|
| Interface and backend | Running and tested |
| Public beta | Open at https://verity-chain.vercel.app. It runs on free hosting, so the first request can be slow |
| Sign-up on the public beta | Open. Confirmation emails are sent through Brevo; check your spam folder too |
| Blockchain | Tested on local Hardhat. **Not deployed to a public network** |
| Support (donations) | Closed |
| Independent audit and legal review | Not done, required before public use |
| License | Not chosen yet. You can read this code, but there is no permission to reuse or redistribute it |

## Documentation

- **Design:** [Backend](docs/BACKEND.md) · [Document upload decision](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) · [Blockchain](docs/BLOCKCHAIN.md) · [PRD coverage](docs/PRD_TRACEABILITY.md)
- **Security:** [Internal audit](docs/security/SECURITY_AUDIT.md) · [Findings](docs/security/ISSUE_REGISTER.md) · [Dependencies](docs/security/DEPENDENCY_AUDIT.md)
- **Deployment:** [Guide](docs/deployment/DEPLOYMENT_GUIDE.md) · [Variables](docs/deployment/ENVIRONMENT_VARIABLES.md) · [Backups](docs/deployment/BACKUP_AND_RECOVERY.md)
- **Testing:** [Results](docs/testing/TEST_RESULTS.md) · [Strategy](docs/testing/TEST_STRATEGY.md) · [Tutorial report in English](docs/tutorial/TEST_REPORT.en.md)
- **More:** [Video chapters](docs/tutorial/VIDEO_CHAPTERS.md) · [Contact](docs/features/CONTACT_AND_CONNECT.md) · [Support](docs/features/DONATION_SYSTEM.md)

Most documents are in Indonesian.
