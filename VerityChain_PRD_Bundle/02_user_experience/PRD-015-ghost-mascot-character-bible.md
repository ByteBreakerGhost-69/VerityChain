# PRD-015: Ghost Mascot Character Bible

**Product:** VerityChain  
**Document type:** Product Requirements Document  
**Status:** Draft for engineering discovery  
**Priority:** P0  
**Owner:** Product + Design + Engineering  
**Related workstream:** 02 User Experience

## 1. Purpose and outcome
Define the original friendly ghost mascot: silhouette, proportions, expressions, poses, personality, accessibility-safe usage, and prohibited misleading endorsements.

The outcome must be a testable product capability, not a mock-only screen. The implementation must explain what data is authoritative, what is derived, and what happens when a dependency is unavailable.

## 2. Problem statement
Users need a dependable way to create, manage, share, or verify trustworthy digital credentials without exposing unnecessary personal information. Existing workflows can be fragmented, difficult to audit, and confusing when status or provenance is uncertain. This requirement addresses the specific capability above while preserving the platform-wide principles of privacy, transparency, interoperability, and accessibility.

## 3. Goals
- Deliver the capability described in this PRD with explicit ownership and measurable acceptance evidence.
- Make the happy path understandable to a first-time user.
- Make failure, uncertainty, and recovery states explicit rather than hiding them.
- Preserve least-privilege access and data minimization.
- Support responsive layouts and keyboard/screen-reader use.
- Provide observability sufficient to diagnose production issues without logging secrets or sensitive claims.

## 4. Non-goals
- Do not place personal data, credential claims, private identifiers, or document contents directly on a public blockchain.
- Do not imply that blockchain anchoring proves the truth of a claim; it proves only the integrity/registration of the anchored reference under documented assumptions.
- Do not introduce a speculative token, speculative yield, or financialized incentive system as a dependency.
- Do not make animation mandatory for task completion.
- Do not silently change existing user permissions or issuer trust status.

## 5. Primary users and permissions
| Actor | Need | Allowed actions | Restrictions |
|---|---|---|---|
| Credential holder | Understand and share own credential | View, manage consent, present | Cannot change issuer-signed claims |
| Issuer operator | Create and manage credentials | Draft, issue, suspend/revoke within policy | Requires authorized role and audit |
| Verifier | Check authenticity and status | Verify disclosed evidence | No access to undisclosed claims |
| Organization admin | Manage organization settings | Manage members and issuer configuration | High-impact actions require step-up |
| Platform support | Resolve operational issues | Minimal support metadata and approved actions | No routine access to plaintext sensitive claims |
| Auditor | Review evidence and controls | Read approved audit exports | Read-only, scoped access |

## 6. User stories
1. As a permitted user, I can complete the primary workflow with clear guidance and confirmation.
2. As a user, I can understand the current state and why an action is unavailable.
3. As an administrator, I can review an auditable record of consequential actions.
4. As a privacy-conscious user, I can disclose only the information required for the current purpose.
5. As a user on a low-powered device, I can complete the task with motion effects reduced or disabled.

## 7. Functional requirements
- **FR-01 — Entry point:** Provide a clearly labeled entry point from the relevant navigation or contextual action.
- **FR-02 — Authorization:** Enforce permission checks on the server for every protected operation; UI hiding is not authorization.
- **FR-03 — Validation:** Validate input at client and server boundaries; return stable, actionable error codes.
- **FR-04 — State handling:** Model loading, success, empty, partial, invalid, unavailable, and retryable states.
- **FR-05 — Audit:** Record actor, action, target reference, timestamp, outcome, and correlation ID for consequential operations. Exclude secrets and unnecessary personal data.
- **FR-06 — Idempotency:** Repeated submissions must not create duplicate effects where the operation can be retried.
- **FR-07 — Recovery:** Provide safe retry, cancellation, or support escalation without losing valid user input.
- **FR-08 — Exportability:** Where relevant, provide a documented export in a stable, machine-readable format.
- **FR-09 — Notifications:** Notify users only when a meaningful state change occurs and their preferences allow it.
- **FR-10 — Documentation:** Publish user-facing and operator-facing documentation before production release.

## 8. UX and UI requirements
- Use the VerityChain design system: clear typography, restrained spectral accent, strong contrast, generous spacing, and consistent status language.
- Establish hierarchy with a page title, one-sentence explanation, primary action, and contextual supporting information.
- Do not communicate status using color alone; pair color with text and iconography.
- Provide visible focus states, semantic labels, accessible names, and logical tab order.
- Use responsive layouts: compact single-column on small screens, progressive multi-column layouts on larger screens.
- Every screen must define loading, empty, error, permission-denied, and success states.
- Keep critical evidence and warnings visible; do not hide them behind decorative animation.

## 9. Motion direction
- Motion should reinforce hierarchy and explain transitions, not decorate every element.
- Use short, consistent transitions (typically 160–280 ms) with ease-out for entrances and ease-in for exits.
- The ghost mascot may guide attention or celebrate a completed non-sensitive action, but must never obscure evidence, impersonate support, or imply a security guarantee.
- Provide a persistent reduced-motion path; honor the operating system preference automatically.
- Avoid parallax-heavy effects on data-dense pages. Pause off-screen decorative animation and respect battery/performance constraints.
- Provide static fallbacks for WebGL, video, and complex scene effects.

## 10. Data and API considerations
Define request/response schemas, validation rules, data classification, retention, and ownership before implementation. Use opaque identifiers. Never put personal data or secret material in URLs, analytics events, or blockchain transactions. All API operations must be authenticated where appropriate, authorized at object level, rate-limited, and traceable through a correlation ID.

## 11. Security and privacy requirements
- Threat-model the workflow and document trust boundaries.
- Apply least privilege and server-side authorization.
- Encrypt sensitive data in transit and at rest.
- Redact tokens, private keys, credential claims, and personal data from logs.
- Protect against replay, CSRF, XSS, injection, enumeration, and abusive automation as relevant.
- Define retention and deletion behavior, including backup and immutable-ledger limitations.
- Require security review for cryptographic, key-management, and smart-contract changes.

## 12. Acceptance criteria
- [ ] Primary user journey can be completed in supported browsers and mobile layouts.
- [ ] Unauthorized users cannot perform the operation by calling the API directly.
- [ ] Input validation and all documented error states have automated tests.
- [ ] Consequential actions produce auditable events without leaking sensitive data.
- [ ] Retry behavior is idempotent or clearly guarded against duplicate effects.
- [ ] Keyboard-only users can complete the journey.
- [ ] Reduced-motion mode preserves all information and functionality.
- [ ] Performance budgets and monitoring signals are documented and tested.
- [ ] User documentation and operator runbook are available.
- [ ] Product, engineering, design, and security owners sign off before release.

## 13. Dependencies and open decisions
- Confirm applicable credential standards and interoperability profile.
- Confirm supported networks and RPC providers only after a documented risk/cost evaluation.
- Confirm data controller/processor responsibilities and jurisdictional requirements with qualified counsel.
- Confirm retention periods and incident escalation ownership.
- Confirm browser/device support matrix.

## 14. Telemetry and operational readiness
Track task completion, validation failures, latency percentiles, dependency error rates, retry volume, and accessibility regressions. Use aggregated or pseudonymous telemetry where possible. Define dashboards, alert thresholds, on-call owner, and rollback trigger before launch.

## 15. Definition of done
Implementation, tests, threat-model updates, accessibility review, documentation, observability, and deployment/rollback notes are complete. Acceptance evidence is linked from the delivery issue or pull request. Any unresolved risk has an explicit owner and an approved disposition.
