# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]  
**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]  
**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]  
**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]  
**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]
**Project Type**: [single/web/mobile - determines source structure]  
**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]  
**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]  
**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

<!--
  ACTION REQUIRED: Complete the tables below to verify compliance with ALL constitution principles.

  For Core Principles (I-VI):
  - Check applicable boxes
  - Add brief justification or "N/A" if not applicable

  For Security Principles (IV.A-IV.I):
  - Mark each principle as applicable or not
  - Document specific compliance approach
  - Reference plan sections where implementation is detailed
  - Use "Security Violations" section if deviation is needed
-->

### Core Principles Compliance

| Principle | Compliant? | Justification / Notes |
|-----------|------------|-----------------------|
| **I. MVP-First Development** | ☐ Yes ☐ No ☐ N/A | [Is this feature in MVP scope? Does it prioritize core functionality?] |
| **II. Explainability is Mandatory** | ☐ Yes ☐ No ☐ N/A | [If recommendation feature: does it include human-readable explanations?] |
| **III. Performance and Optimization** | ☐ Yes ☐ No ☐ N/A | [Does this feature meet <2s response time? Are queries indexed? Is TMDB cached?] |
| **IV. Security by Default** | ☐ Yes ☐ No | **See detailed Security Principles table below** |
| **V. Clean Architecture** | ☐ Yes ☐ No | [Does design maintain layer separation? Frontend/Backend/DB/TMDB boundaries clear?] |
| **VI. Data-Driven Decisions** | ☐ Yes ☐ No ☐ N/A | [If algorithm changes: are metrics defined? Are weights configurable?] |

### Security Principles Compliance (Section IV Detail)

<!--
  CRITICAL: All 9 security principles MUST be addressed.
  - Mark "Applicable? = Yes" if this feature touches that security domain
  - Mark "Applicable? = No" only if genuinely not relevant (rare for most features)
  - If applicable, provide specific compliance approach and reference plan sections
  - If deviation needed, document in "Security Violations" section below
-->

| Principle | Applicable? | Compliance Approach | Plan Section Reference |
|-----------|-------------|---------------------|------------------------|
| **IV.A: Authentication & Authorization** | ☐ Yes ☐ No | [e.g., "JWT validation on all protected endpoints, bcrypt for passwords (cost 12), session expiry 1h"] | [e.g., Data Model, API Contracts] |
| **IV.B: Input Validation & Sanitization** | ☐ Yes ☐ No | [e.g., "Server-side validation for all inputs, parameterized queries, whitelist validation for ratings (1-5)"] | [e.g., API Contracts, Data Model] |
| **IV.C: PII Handling** | ☐ Yes ☐ No | [e.g., "Generic error messages ('Invalid credentials'), no email logging, password reset generic confirmation"] | [e.g., API Contracts, Error Handling] |
| **IV.D: Secret Management** | ☐ Yes ☐ No | [e.g., "JWT secret in process.env.JWT_SECRET, TMDB key backend-only, .env git-ignored"] | [e.g., Technical Context, Data Model] |
| **IV.E: API Security** | ☐ Yes ☐ No | [e.g., "Rate limiting 100/15min authenticated, 10/15min public, CORS to https://apppelis.com, helmet headers"] | [e.g., API Contracts, Technical Context] |
| **IV.F: Secure Communication** | ☐ Yes ☐ No | [e.g., "HTTPS enforced in prod, cookies with Secure + HttpOnly flags, DB TLS connections"] | [e.g., Technical Context, Deployment] |
| **IV.G: Data Protection at Rest** | ☐ Yes ☐ No | [e.g., "bcrypt password hashing, no plaintext passwords, encrypted DB backups (ops)"] | [e.g., Data Model, Deployment] |
| **IV.H: Error Handling & Fail-Safe** | ☐ Yes ☐ No | [e.g., "Generic errors to users, no stack traces, auth fails deny access, detailed logs server-side"] | [e.g., API Contracts, Error Handling] |
| **IV.I: Separation of Responsibilities** | ☐ Yes ☐ No | [e.g., "Frontend presentation only, backend service layer for business logic, repository for DB access"] | [e.g., Architecture, Project Structure] |

### Security Violations

<!--
  ONLY fill this section if you have justified deviations from security principles.
  Empty violations section = full compliance (preferred).
-->

> **Fill ONLY if Security Principles table has non-compliant items that must be justified**

| Principle Violated | Why Needed | Simpler Compliant Alternative Rejected Because | Mitigation |
|-------------------|------------|-----------------------------------------------|------------|
| [e.g., IV.D Secret Management] | [specific reason] | [why compliant approach doesn't work] | [how risk is reduced] |

**Note**: Unjustified security violations MUST be refactored before merge.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
# [REMOVE IF UNUSED] Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# [REMOVE IF UNUSED] Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# [REMOVE IF UNUSED] Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure: feature modules, UI flows, platform tests]
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
