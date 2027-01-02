<p align="center">
  <a href="https://verity-chain.vercel.app">
    <img src="docs/gambar/spanduk-en.png" alt="VerityChain — Prove Only What Matters." width="100%">
  </a>
</p>

<h1 align="center">VerityChain</h1>

<p align="center">
  <strong>Prove only what matters.</strong><br>
  Verifiable digital credentials, with disclosure decisions kept in the hands of their owners.
</p>

<p align="center">
  <a href="https://verity-chain.vercel.app"><img src="https://img.shields.io/badge/OPEN%20APP-VerityChain-6957D5?style=for-the-badge" alt="Open VerityChain"></a>
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/ByteBreakerGhost-69/VerityChain/ci.yml?branch=main&label=CI&style=for-the-badge" alt="CI status"></a>
</p>

<p align="center">
  <a href="README.md">Bahasa Indonesia</a> ·
  <a href="README.en.md"><strong>English</strong></a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 18">
  <img src="https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white" alt="Solidity 0.8.28">
  <img src="https://img.shields.io/badge/License-Not%20chosen-lightgrey" alt="License not yet chosen">
</p>

---

> [!IMPORTANT]
> **Development status:** VerityChain is still under active development. The public website currently runs on free-tier services, so availability, quotas, and response times may be limited. An independent security audit and legal review have not been completed. Do not use it to issue real diplomas or other legally consequential documents.

## Table of contents

- [About VerityChain](#about-veritychain)
- [Demo and screenshots](#demo-and-screenshots)
- [Key features](#key-features)
- [How it works](#how-it-works)
- [Technology and project structure](#technology-and-project-structure)
- [Run locally](#run-locally)
- [Testing](#testing)
- [Security and privacy](#security-and-privacy)
- [Status and limitations](#status-and-limitations)
- [Documentation](#documentation)

## About VerityChain

VerityChain is a digital credential platform that helps organizations issue digitally signed credentials. Credential holders choose which information to disclose, while verifiers can check authenticity and status without creating an account.

The project is built around three principles:

| Principle | What it means |
|---|---|
| **Privacy by design** | Holders choose which parts of their information are disclosed to a verifier. |
| **Verifiability** | Verifiers can check credential proofs and status. |
| **Inspectable records** | A Merkle-based transparency log helps detect changes to recorded entries. |

## Demo and screenshots

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">
    <img src="docs/gambar/cuplikan-tur.webp" alt="VerityChain product tour preview — click to open the video" width="82%">
  </a>
</p>

<p align="center">
  <strong><a href="https://verity-chain.vercel.app">Open the app</a></strong> ·
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">Watch the product tour (3 min 26 sec)</a> ·
  <a href="docs/media/veritychain-product-walkthrough.srt">Read the tour subtitles (SRT)</a>
</p>

The product tour has no audio; its explanations appear as on-screen text. The on-screen text is in Indonesian.

### Interface gallery

<table>
  <tr>
    <td align="center" width="25%">
      <a href="docs/gambar/beranda-en.png"><img src="docs/gambar/beranda-en.png" alt="Home page" width="100%"></a>
      <sub><strong>Home</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/ringkasan-en.png"><img src="docs/gambar/ringkasan-en.png" alt="Issuer overview" width="100%"></a>
      <sub><strong>Issuer overview</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/periksa-en.png"><img src="docs/gambar/periksa-en.png" alt="Credential verification" width="100%"></a>
      <sub><strong>Verification</strong></sub>
    </td>
    <td align="center" width="25%">
      <a href="docs/gambar/riwayat-en.png"><img src="docs/gambar/riwayat-en.png" alt="VerityChain on a phone" width="72%"></a>
      <sub><strong>Mobile</strong></sub>
    </td>
  </tr>
</table>

All screenshots come from the running application and use sample data. The interface offers two visual styles, **Smooth** and **Pixel**, each with light and dark themes. It supports Indonesian, English, and Simplified Chinese. The initial language is selected using the user's region and then browser language; switching languages does not reload the page.

### Video tutorials

- **English:** [Run VerityChain from GitHub through the test suite](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4) — about 15 minutes.
- **Bahasa Indonesia:** [Tutorial berbahasa Indonesia](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4).
- **简体中文:** [中文教程](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4).

## Key features

### Four roles, one workflow

<table>
  <tr>
    <td width="64" align="center"><img src="docs/gambar/ikon-penerbit.png" width="44" alt="Issuer icon"></td>
    <td>
      **Issuer**<br>
      Creates templates; issues, suspends, and revokes credentials; and manages members, keys, and the audit trail.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemegang.png" width="44" alt="Holder icon"></td>
    <td>
      **Holder**<br>
      Stores credentials in a wallet, shares selected information through a code or QR, withdraws access, and creates live proofs from their own device.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemeriksa.png" width="44" alt="Verifier icon"></td>
    <td>
      **Verifier**<br>
      Checks a code or requests a live proof without an account. Results explain what was and was not proven.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pengelola.png" width="44" alt="Platform operator icon"></td>
    <td>
      **Platform operator**<br>
      Reviews and freezes issuers without being able to view credential contents.
    </td>
  </tr>
</table>

### Capability overview

| Capability | Status |
|---|---|
| Issue, selectively share, verify, suspend, and revoke credentials | ✅ Built and tested |
| Holder-device-bound live proof (SD-JWT+KB) | ✅ Built and tested |
| Two-step verification, personal-data download, and privacy policy | ✅ Built and tested; legal text has not been reviewed by a legal professional |
| Sending credentials to other wallets through OpenID4VCI | 🧪 Tested with a third-party library; disabled by default |
| Transparency log with Merkle proofs (RFC 6962) and audit trail | ✅ Built and tested |
| Recording Merkle roots on a blockchain | 🧪 Experimental; tested on local Hardhat only |
| Digital copies of diplomas and transcripts | ✅ Available; they [accompany](docs/features/IJAZAH_DAN_TRANSKRIP.md) the official document and do not replace it (Indonesian) |
| Diploma or transcript file uploads | Not available; see [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) (Indonesian) |

## How it works

The main workflow connects issuers, holders, and verifiers. Information that the holder does not choose to disclose remains undisclosed.

```mermaid
flowchart LR
  A["Issuer"] -->|claims| B["Digital signature"]
  B -->|credential| C["Holder's wallet"]
  C --> D["Choose what to disclose"]
  D --> E["Device-bound proof"]
  E -->|code or QR| F["Verifier"]
  F -->|check status| G["Active, suspended, or revoked"]
  B -->|fingerprint only| H["Merkle transparency log"]
  F -->|verify proof| H
  H -.->|Merkle root| I["Optional blockchain"]
```

**Privacy boundary:** credential names and grades are not written to the log or blockchain. The log stores fingerprints; if blockchain anchoring is enabled, it receives only the log size and Merkle root.

## Technology and project structure

| Area | Responsibility | Main technologies |
|---|---|---|
| `web/` | User interface | React 19, TypeScript 7, Vite 8 |
| `server/` | API, application rules, and storage | Node.js 24, Hono 5, PostgreSQL |
| `contracts/` | `VerityAnchor` smart contract | Solidity 0.8.28, Hardhat 3 |
| `e2e/` | Browser-based end-to-end tests | Playwright, axe-core |

## Run locally

### Requirements

- [Node.js](https://nodejs.org), version 24 or newer.
- Git.

A development database is created automatically. Run the following commands in a terminal.

### 1. Clone the repository and install dependencies

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

### 2. Start the backend

Open the first terminal:

```bash
npm --prefix server run dev
```

The backend runs on port `8787`.

### 3. Start the frontend

Open a second terminal:

```bash
npm --prefix web run dev
```

The frontend runs on port `5173`. Open **http://localhost:5173** in your browser.

### Confirming an account during development

In development mode, email is not sent over the internet. Confirmation links are written to `server/data/surel/`. Open the newest file in that folder to retrieve the link.

### Granting an account platform-operator access

Register and confirm the account first. Stop the backend, then run:

```bash
npm --prefix server run admin -- platform:grant you@example.com
```

An operator cannot approve an organization they submitted. Use two different accounts to test the complete approval flow.

<details>
  <summary><strong>Troubleshooting</strong></summary>

  | Issue | What to try |
  |---|---|
  | Development database is already in use | Make sure another backend process has stopped, then retry. |
  | The page opens, but sign-in or verification does not work | Make sure the backend is running in the first terminal. |
  | Port 8787 or 5173 is already in use | Stop the program using that port, then restart the relevant service. |
  | Browser tests cannot find Chromium | Run `npm --prefix e2e run browser`, or use an installed browser with `UJI_CHANNEL=msedge` or `UJI_CHANNEL=chrome`. |

</details>

## Testing

Local tests do not require public blockchain transactions or real funds.

### Main test commands

```bash
npm --prefix contracts ci
npm --prefix contracts run build
npm --prefix e2e ci
npm --prefix e2e run browser
npm --prefix web run build
```

### Automated checks

GitHub Actions runs checks across several layers:

- Backend tests and type checking.
- PostgreSQL 18, backup, and recovery.
- Smart contracts and local blockchain integration.
- Interface builds and browser-based end-to-end tests.
- Docker Compose using a production-style configuration.
- Dependency audits, container-image scanning, SBOM generation, and secret scanning.

See the [CI workflow](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml) for the latest results and the [test results](docs/testing/TEST_RESULTS.md) for detailed records and known testing limitations (Indonesian).

## Security and privacy

- Credential contents are encrypted in the database using AES-256-GCM.
- Passwords are stored as scrypt hashes.
- Verifiers receive only the claims disclosed by the holder; all other claims remain hidden.
- VerityChain never asks users for a recovery phrase, private key, PIN, or one-time password.

> [!WARNING]
> **No independent security audit has been completed.** The available review is an internal assessment and is not a substitute for an independent audit. Do not use VerityChain for real diplomas or legally consequential documents until both a security audit and legal review are complete.

Security documentation:
- [Internal security review](docs/security/SECURITY_AUDIT.md) (Indonesian)
- [Threat model](docs/security/THREAT_MODEL.md) (Indonesian)
- [Cryptography review](docs/security/CRYPTOGRAPHY_REVIEW.md) (Indonesian)
- [Security findings register](docs/security/ISSUE_REGISTER.md) (Indonesian)

## Status and limitations

| Area | Current status |
|---|---|
| Interface and backend | Running and tested |
| Public website | [verity-chain.vercel.app](https://verity-chain.vercel.app) — hosted on a free tier; the first request may be slower |
| Public beta registration | Open; confirmation emails are sent through Brevo. Check your spam folder if an email does not arrive |
| Blockchain | Tested on local Hardhat; not deployed to a public network |
| Support/donations | Disabled |
| Independent audit and legal review | Not completed; required before real-world use |
| License | Not chosen. The source code is publicly readable, but reuse and redistribution permissions have not been granted |

## Documentation

| Topic | Resources |
|---|---|
| Architecture and design | [Backend](docs/BACKEND.md) · [Blockchain](docs/BLOCKCHAIN.md) · [PRD traceability](docs/PRD_TRACEABILITY.md) |
| Product decisions | [Diploma-upload decision](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) (Indonesian) |
| Security | [Internal review](docs/security/SECURITY_AUDIT.md) · [Findings register](docs/security/ISSUE_REGISTER.md) · [Dependency audit](docs/security/DEPENDENCY_AUDIT.md) |
| Deployment and operations | [Deployment guide](docs/deployment/DEPLOYMENT_GUIDE.md) · [Environment variables](docs/deployment/ENVIRONMENT_VARIABLES.md) · [Backup and recovery](docs/deployment/BACKUP_AND_RECOVERY.md) |
| Testing | [Test results](docs/testing/TEST_RESULTS.md) · [Test strategy](docs/testing/TEST_STRATEGY.md) · [English tutorial report](docs/tutorial/TEST_REPORT.en.md) |
| More | [Video chapters](docs/tutorial/VIDEO_CHAPTERS.md) · [Contact](docs/features/CONTACT_AND_CONNECT.md) · [Support](docs/features/DONATION_SYSTEM.md) |

Most project documentation is currently written in Indonesian.

---

<p align="center">
  <strong>VerityChain</strong><br>
  <sub>Prove only what matters.</sub><br>
  <a href="https://verity-chain.vercel.app">Open the app</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/issues">Report an issue</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions">View CI</a>
</p>
