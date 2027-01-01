# Architecture Decision Baseline

## Proposed high-level shape
- Web client: TypeScript + a modern React framework.
- UI motion: CSS/WAAPI for routine interactions; a motion library only where it adds value; optional WebGL for isolated hero scenes.
- API: typed REST or RPC boundary with explicit versioning.
- Core data: relational database for organizations, credential metadata, permissions, and workflow state.
- Object storage: encrypted off-chain storage for permitted artifacts.
- Blockchain adapter: isolated service boundary so networks can be evaluated or replaced.
- Contracts: minimal registry/status anchoring only after threat model and independent review.
- Identity: standards-compatible credentials and proofs, selected after interoperability spike.
- Observability: structured logs, metrics, traces, redaction, and audit events.

## Key decisions still open
1. Which credential standards/profile and proof suites are required?
2. Which jurisdictions and privacy obligations apply?
3. Which networks meet security, finality, cost, and ecosystem criteria?
4. Is on-chain status anchoring necessary for the MVP, or can a signed off-chain transparency log satisfy the first pilot?
5. What are the issuer assurance tiers and review process?
6. Which data must be retained, for how long, and by whom?

## Architecture guardrails
- Never store personal data or private credential claims on public chains.
- Never trust client-side authorization.
- Never treat a successful transaction as proof that a claim is true.
- Make chain access replaceable and observable.
- Require key rotation, recovery, and incident procedures.
