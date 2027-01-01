# Delivery and Git Governance

## Branch strategy
- Keep `main` protected.
- Use short-lived feature branches such as `docs/prd-bundle-v1`.
- Require review and CI checks before merging.
- Do not force-push shared branches.
- Do not commit secrets, API keys, private keys, production data, or user credential samples.

## Commit convention
Use conventional, descriptive messages, for example:
- `docs(prd): add VerityChain product requirements bundle`
- `feat(issuer): add credential template workflow`
- `fix(verification): handle revoked credential state`

## Definition of ready
A task has a user outcome, scope, acceptance criteria, dependencies, data classification, security considerations, and test expectations.

## Definition of done
Code and tests pass, accessibility is reviewed, docs are updated, telemetry is available, security impact is reviewed, and rollback is understood.

## Automation policy
Automate lint, typecheck, unit/integration tests, dependency scanning, secret scanning, and build checks. Production deployment requires explicit environment protections and human review.
