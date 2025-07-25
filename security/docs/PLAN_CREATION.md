# 🗂️ LLRT Plan-Creation Guide

This document explains **how to craft multi-phase implementation plans** ("P-plans") that can be executed by independent LLM workers while guaranteeing incremental quality gates.  Refer to this whenever you ask an LLM to generate a new plan.

---

## 1. Folder & File Structure

```
project-plans/<feature-slug>/
  00-<overview>.md       ← **Overview** (title, objectives, requirements, pseudocode, restrictions)
  01-<title>.md          ← Phase *N* task description
  01a-<title>-verification.md  ← Phase *N*a verification task
  02-…
  02a-…
  …
```

* Use **two-digit numeric prefixes** for chronological ordering.
* Every implementation phase *N* **must** be immediately followed by a verification phase *N*a.
* The final plan should include as many phases as needed (stubs, TDD, impl, UI, integration, release).

---

## 1a. Content of an **Overview** file (`00-*.md`)

The overview file establishes the context for all subsequent phases and **must be written by the plan author** (not the LLM worker). It should include:

1. **Title** – Project or feature name (H1 heading).
2. **Summary of Objectives** – 2–4 sentences describing what the feature achieves and why.
3. **Key Requirements** – bullet list of must-have functional and non-functional requirements.
4. **Pseudocode / High-Level Design** – optional code blocks illustrating the main data flow, class relationships, or algorithms.
5. **Restrictions & Constraints** – explicit technology bans, performance targets, coding standards, or security constraints (e.g., *"Do **not** use wink-js; follow TYPESCRIPT_STANDARDS.md"*).
6. **Performance Targets (optional)** – measurable latency, memory, or throughput goals (e.g., *"process 10 k items <50 ms, peak RSS <64 MB"*).

### Requirement Tagging

Prefix every key requirement line with a unique label like `[REQ-001]`. These tags will be used by both tests and verification scripts to ensure traceability.

The overview file is informational; it has **no paired verification file**.

---

## 2. Content of an **Implementation Phase** file (`NN-*.md`)

1. **Heading** – `# Phase <index> – <short title> (<feature-slug>)`.
2. **STOP banner** – instructs the worker to cease after tasks are done.
3. **Goal** – concise objective.
4. **Deliverables** – bullet list with explicit paths & API contracts.
5. **Checklist (implementer)** – GitHub-style checkboxes `[ ]`; must be ticked (`[x]`) by the worker before finishing.
6. **Self-verify** – terminal commands the worker must run locally to prove success (e.g., `npm run typecheck`). **Use Vitest as described in [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) and [`MOCKING_STRATEGY.md`](./MOCKING_STRATEGY.md) for all tests.**
7. **End note** – *"STOP. Wait for Phase X verification."*

### Mandatory Rules for Implementation Phases

* **NO reverse tests**: workers cannot write tests that expect `NotYetImplemented` or any stub error. Tests **must assert the final, intended behaviour as if the implementation already existed**, and are allowed to fail until later implementation phases.
* **Stub phases** must throw `NotYetImplemented` from all new methods.
* Workers **must not** remove type checking or disable ESLint.
* Each phase may only run the tests it expects to pass; earlier failing tests are acceptable until their scheduled phase.
* The worker must check off every box in the checklist before stopping.
* **Durability of specs**: Tests introduced in **Phase 2 – TDD Specification** must remain **unchanged** and pass in Phase 3 (Core Implementation). They may not be removed, skipped, or rewritten to accommodate stub logic.
* **Comprehensive specification**: **Every functional requirement that will exist in the final implementation phase must already be asserted by Phase-2 tests.** This includes happy paths, edge cases, error handling, any stated performance targets, and concurrency guarantees. Implementation phases may add *regression* tests only when fixing bugs; they may **not** add new baseline requirements.
* **Requirement tags in tests**: Each Phase-2 test file must reference at least one `[REQ-xxx]` tag from the overview in a comment (e.g., `// REQ-003 – handles empty input`). This links code coverage to requirements.

---

## 3. Content of a **Verification Phase** file (`NNa-*-verification.md`)

1. **Heading** – `# Phase <index>a – Verification of <title> (<feature-slug>)`.
2. **Verification Steps** – numbered list describing exact commands and grep checks to prove deliverables.
3. **Outcome section** – instruction to emit `✅` or a list of `❌` failures.

### Mandatory Rules for Verification Phases

* Must aggressively look for *cheating* (e.g., hidden logic in stubs, unchecked boxes, tests that catch the stub error).
* Must **grep the test suite** for `NotYetImplemented`, `throw(`, `.toThrow`, `TODO`, `.skip`, or `.only` and **fail** if any are found in tests targeting the new feature.
* Should run linter, type-checker, and the relevant test scope.
* Must fail if any checklist item remains unchecked.
* Must verify that **each deliverable listed for future implementation phases is referenced in at least one Phase-2 test file** (e.g., via grep against function/class names or public API paths).
* Must verify that **every `[REQ-xxx]` tag from the overview appears in the Phase-2 test suite** (`grep -R "REQ-" test | sort -u`). Fail if any tag is missing.
* Must enforce **code-coverage threshold** by running `npm run test -- --coverage --maxWorkers=2` and parsing `coverage/coverage-summary.json` to ensure `lines.pct ≥ 90`.
* Must enforce **restriction bans** by grepping for banned libraries (e.g., `wink-js`) listed in the overview restrictions section.

---

## 4. Phase Sequence Template

The recommended minimal sequence:

0. **Overview** – provide project title, objectives, requirements, pseudocode, and restrictions.
1. **Stub Scaffolding** – create compile-able skeleton throwing `NotYetImplemented`.
2. **TDD Specification** – write the **full, behaviour-driven** test suite *as if the feature were fully implemented* (no reverse tests; **do not** assert the stub's thrown error).
   - Cover **all** deliverables planned for Phases 3-N.
   - Include positive, negative, boundary, and failure-mode scenarios.
   - Aim for >90 % line coverage on new files *after implementation* – enforce via coverage thresholds in verification.
   - Reference corresponding `[REQ-xxx]` tags in comments within the tests.
3. **Core Implementation** – implement logic until Phase-2 tests pass.
4. **UI / Integration** – build components, wire events, enable feature flags.
5. **Final Regression & Release** – run full test suite & update docs.

Each step is paired with its own `a` verification step.

---

## 5. Checklist for Plan Authors

- [ ] Use two-digit numeric prefixes and matching `a` files.
- [ ] Every deliverable lists **exact** file paths.
- [ ] Include linter & type-check commands in self-verify sections.
- [ ] Document rules: **no reverse tests (never assert `NotYetImplemented`)**, stub methods throw `NotYetImplemented`, tick checkboxes.
- [ ] Include **grep examples** in verification files that search for `NotYetImplemented`, `throw(`, `.toThrow`, `TODO`, `.skip`, or `.only`.
- [ ] Ensure Phase-2 tests cover **every deliverable** planned for later phases (use grep mapping in verification).
- [ ] Set code-coverage threshold (e.g., 90 %) in Phase-2a verification for new source files.
- [ ] Ensure all `[REQ-xxx]` tags from 00-overview.md are cross-referenced by Phase-2 tests.
- [ ] Add grep checks in verification phases for banned libraries listed in overview restrictions.

---

## 6. Example

See `project-plans/task-ticker-p1/` for a fully-fleshed plan following this template.

---

Happy planning! 