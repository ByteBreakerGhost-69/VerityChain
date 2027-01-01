# Test report

[Bahasa Indonesia](TEST_REPORT.md) · **English** · [简体中文](TEST_REPORT.zh-CN.md)

Run on 1 January 2027 on Ubuntu 26.04.1 (WSL 2) with Node.js 24.24.0.

## Summary

| Test | Command | Result |
|---|---|---|
| Backend types | `npm --prefix server run check` | PASSED |
| Backend | `npm --prefix server test` | PASSED, 30 of 30 |
| Frontend types, translations, and build | `npm --prefix web run build` | PASSED, every sentence in three languages |
| Smart contract | `npm --prefix contracts test` | PASSED, 12 of 12 |
| Server and contract on local Hardhat | `npm --prefix server run test:chain` | PASSED, 12 of 12 |
| Full flow in a browser | `npm --prefix e2e test` | PASSED, 27 of 27 |
| Public deployment on Base Sepolia | not run | **BLOCKED**: no test ETH yet |

## Mistakes found

| Mistake | Status |
|---|---|
| Leaving a page and quickly coming back changed the address but not the screen | Fixed, with its own test |
| History showed "recorded on the blockchain" before "recorded in the log" when the block clock lagged | Fixed, with its own test |
| The top bar was too wide on small phones after the language button was added | Fixed, checked from 320 to 1366 pixels in three languages |

## Network used

Blockchain tests use Hardhat on `127.0.0.1` with chain ID 31337. There is no real money and no public transaction. These results do **not** prove that the contract is deployed on Base Sepolia.

## Known warning

Installing `contracts` reports 3 high severity vulnerabilities. They come from an old zod version used by Hardhat, a build and test tool that is not part of the server. The automatic fix would downgrade Hardhat, so it isn't applied.

## Not tested

- Base Sepolia and the real MetaMask.
- Real phones. Phone sizes are only simulated in a browser.
- Safari and Firefox in this round.
- An independent security audit.
- Diploma and transcript templates, because they don't exist yet.
- Translations haven't been reviewed by native speakers.
