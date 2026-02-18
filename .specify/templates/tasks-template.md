---

description: "Task list template for feature implementation"
---

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume single project - adjust based on plan.md structure

<!-- 
  ============================================================================
  IMPORTANT: The tasks below are SAMPLE TASKS for illustration purposes only.
  
  The /speckit.tasks command MUST replace these with actual tasks based on:
  - User stories from spec.md (with their priorities P1, P2, P3...)
  - Feature requirements from plan.md
  - Entities from data-model.md
  - Endpoints from contracts/
  
  Tasks MUST be organized by user story so each story can be:
  - Implemented independently
  - Tested independently
  - Delivered as an MVP increment
  
  DO NOT keep these sample tasks in the generated tasks.md file.
  ============================================================================
-->

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Initialize [language] project with [framework] dependencies
- [ ] T003 [P] Configure linting and formatting tools

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

Examples of foundational tasks (adjust based on your project):

- [ ] T004 Setup database schema and migrations framework
- [ ] T005 [P] Implement authentication/authorization framework
- [ ] T006 [P] Setup API routing and middleware structure
- [ ] T007 Create base models/entities that all stories depend on
- [ ] T008 Configure error handling and logging infrastructure
- [ ] T009 Setup environment configuration management

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 1 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T010 [P] [US1] Contract test for [endpoint] in tests/contract/test_[name].py
- [ ] T011 [P] [US1] Integration test for [user journey] in tests/integration/test_[name].py

### Implementation for User Story 1

- [ ] T012 [P] [US1] Create [Entity1] model in src/models/[entity1].py
- [ ] T013 [P] [US1] Create [Entity2] model in src/models/[entity2].py
- [ ] T014 [US1] Implement [Service] in src/services/[service].py (depends on T012, T013)
- [ ] T015 [US1] Implement [endpoint/feature] in src/[location]/[file].py
- [ ] T016 [US1] Add validation and error handling
- [ ] T017 [US1] Add logging for user story 1 operations

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 2 (OPTIONAL - only if tests requested) ⚠️

- [ ] T018 [P] [US2] Contract test for [endpoint] in tests/contract/test_[name].py
- [ ] T019 [P] [US2] Integration test for [user journey] in tests/integration/test_[name].py

### Implementation for User Story 2

- [ ] T020 [P] [US2] Create [Entity] model in src/models/[entity].py
- [ ] T021 [US2] Implement [Service] in src/services/[service].py
- [ ] T022 [US2] Implement [endpoint/feature] in src/[location]/[file].py
- [ ] T023 [US2] Integrate with User Story 1 components (if needed)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - [Title] (Priority: P3)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 3 (OPTIONAL - only if tests requested) ⚠️

- [ ] T024 [P] [US3] Contract test for [endpoint] in tests/contract/test_[name].py
- [ ] T025 [P] [US3] Integration test for [user journey] in tests/integration/test_[name].py

### Implementation for User Story 3

- [ ] T026 [P] [US3] Create [Entity] model in src/models/[entity].py
- [ ] T027 [US3] Implement [Service] in src/services/[service].py
- [ ] T028 [US3] Implement [endpoint/feature] in src/[location]/[file].py

**Checkpoint**: All user stories should now be independently functional

---

[Add more user story phases as needed, following the same pattern]

---

## Phase N-1: Security Validation

<!--
  PURPOSE: Verify compliance with Constitution Section IV (Security by Default)
  TIMING: After all functional user stories complete, before polish phase
  SCOPE: Only include tasks for security principles marked "Applicable: Yes" in plan.md

  This phase validates the 9 security principles:
  - IV.A: Authentication & Authorization
  - IV.B: Input Validation & Sanitization
  - IV.C: PII Handling
  - IV.D: Secret Management
  - IV.E: API Security
  - IV.F: Secure Communication
  - IV.G: Data Protection at Rest
  - IV.H: Error Handling & Fail-Safe
  - IV.I: Separation of Responsibilities

  NOTE: These are VALIDATION tasks (testing implemented security), not implementation tasks.
-->

**Purpose**: Validate security principles compliance across all implemented features

**Prerequisites**: All user story implementations complete

### IV.A: Authentication & Authorization Validation

- [ ] TSEC01 [P] [SEC] Verify expired JWT tokens are rejected with 401 Unauthorized
- [ ] TSEC02 [P] [SEC] Verify missing authentication tokens return 401 on protected endpoints
- [ ] TSEC03 [P] [SEC] Verify password hashing uses bcrypt with cost factor ≥12
- [ ] TSEC04 [P] [SEC] Verify session tokens expire after configured inactivity period
- [ ] TSEC05 [SEC] Test password reset tokens are single-use and expire within 15 minutes

### IV.B: Input Validation & Sanitization

- [ ] TSEC06 [P] [SEC] Test SQL injection attempts are blocked by parameterized queries
- [ ] TSEC07 [P] [SEC] Verify out-of-range inputs (e.g., rating = 10) return 400 Bad Request
- [ ] TSEC08 [P] [SEC] Verify invalid input types (e.g., string for integer field) return 400
- [ ] TSEC09 [SEC] Test special characters and Unicode in inputs don't break validation

### IV.C: PII Handling

- [ ] TSEC10 [P] [SEC] Verify authentication errors use generic messages ("Invalid credentials" - no email leaking)
- [ ] TSEC11 [P] [SEC] Check application logs don't contain PII (emails, passwords, IP addresses)
- [ ] TSEC12 [SEC] Verify password reset confirmation is generic ("If email exists..." messaging)
- [ ] TSEC13 [SEC] Test user deletion cascades to all related data (GDPR compliance)

### IV.D: Secret Management

- [ ] TSEC14 [P] [SEC] Grep codebase for hardcoded secrets (should find NONE)
- [ ] TSEC15 [P] [SEC] Verify .env file is git-ignored and .env.example exists
- [ ] TSEC16 [P] [SEC] Confirm JWT_SECRET and TMDB_API_KEY load from environment variables
- [ ] TSEC17 [SEC] Verify application fails gracefully when required secrets are missing

### IV.E: API Security

- [ ] TSEC18 [P] [SEC] Test rate limiting blocks requests after limit (e.g., 10 requests / 15 min for public endpoints)
- [ ] TSEC19 [P] [SEC] Verify CORS policy blocks requests from unauthorized origins
- [ ] TSEC20 [P] [SEC] Check security headers present (X-Content-Type-Options, X-Frame-Options, etc.)
- [ ] TSEC21 [SEC] Test pagination enforces maximum page size limits (e.g., max 100 items)

### IV.F: Secure Communication

- [ ] TSEC22 [P] [SEC] Verify HTTP requests redirect to HTTPS in production configuration
- [ ] TSEC23 [P] [SEC] Check session cookies have Secure and HttpOnly flags set
- [ ] TSEC24 [P] [SEC] Verify database connections use TLS in production configuration
- [ ] TSEC25 [SEC] Confirm TMDB API calls use HTTPS endpoints (not HTTP)

### IV.G: Data Protection at Rest

- [ ] TSEC26 [P] [SEC] Verify passwords stored as bcrypt hashes (NOT plaintext or encrypted)
- [ ] TSEC27 [P] [SEC] Check database schema: password_hash column exists, no password column
- [ ] TSEC28 [SEC] Verify cache layers don't contain authentication tokens or passwords
- [ ] TSEC29 [SEC] Confirm database backup encryption documented in deployment guide

### IV.H: Error Handling & Fail-Safe

- [ ] TSEC30 [P] [SEC] Trigger unhandled exception and verify no stack trace exposed to user
- [ ] TSEC31 [P] [SEC] Test database errors return generic messages (no schema information leaked)
- [ ] TSEC32 [P] [SEC] Verify authentication failures default to deny access (fail-safe)
- [ ] TSEC33 [SEC] Check error logs contain detailed info while user responses are generic

### IV.I: Separation of Responsibilities

- [ ] TSEC34 [P] [SEC] Code review: Verify no password hashing or JWT signing in frontend
- [ ] TSEC35 [P] [SEC] Code review: Verify no authorization logic in frontend (backend only)
- [ ] TSEC36 [P] [SEC] Code review: Verify database access goes through repository/service layer
- [ ] TSEC37 [SEC] Code review: Verify TMDB API calls encapsulated in dedicated service module

### Security Documentation & Checklist

- [ ] TSEC38 Generate security checklist using: `/checklist security [feature-name]`
- [ ] TSEC39 Review security checklist and verify all items checked
- [ ] TSEC40 Document any security violations in plan.md "Security Violations" section

**Checkpoint**: All applicable security principles validated - feature is security-compliant

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] TXXX [P] Documentation updates in docs/
- [ ] TXXX Code cleanup and refactoring
- [ ] TXXX Performance optimization across all stories
- [ ] TXXX [P] Additional unit tests (if requested) in tests/unit/
- [ ] TXXX Security hardening
- [ ] TXXX Run quickstart.md validation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together (if tests requested):
Task: "Contract test for [endpoint] in tests/contract/test_[name].py"
Task: "Integration test for [user journey] in tests/integration/test_[name].py"

# Launch all models for User Story 1 together:
Task: "Create [Entity1] model in src/models/[entity1].py"
Task: "Create [Entity2] model in src/models/[entity2].py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
