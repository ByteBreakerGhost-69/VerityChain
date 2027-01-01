import { defineConfig } from 'hardhat/config'

/** Hanya untuk membangun dan menguji. Pemasangan kontrak memakai scripts/deploy.ts. */
export default defineConfig({
  solidity: { version: '0.8.28', settings: { optimizer: { enabled: true, runs: 1000 }, evmVersion: 'cancun' } },
  paths: { sources: './src', tests: { solidity: './test' } },
  test: { solidity: { fuzz: { runs: 256 }, invariant: { runs: 64, depth: 40, failOnRevert: false } } },
})
