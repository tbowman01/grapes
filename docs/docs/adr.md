---
sidebar_position: 9
---

# Architecture Decision Records

This page provides an index of all Architecture Decision Records (ADRs) in the GRAPES Hub project.

## What are ADRs?

Architecture Decision Records document important architectural decisions made in the project,
including the context, decision, and consequences of each choice.

## ADR Index

| # | Title | Date | Status |
|---|-------|------|--------|
| 0001 | [1. Record Architecture Decisions](https://github.com/tbowman01/grapes/blob/main/.adr/0001-record-architecture-decisions.md) | 2025-11-12 | Accepted |
| 0002 | [2. Use Promptfoo for AI Model Evaluations](https://github.com/tbowman01/grapes/blob/main/.adr/0002-use-promptfoo-for-evaluations.md) | 2025-11-12 | Accepted |
| 0003 | [3. Support Both GitHub and GitLab](https://github.com/tbowman01/grapes/blob/main/.adr/0003-support-github-and-gitlab.md) | 2026-11-27 | Accepted |

## Creating a New ADR

To create a new ADR:

1. Create a new file in `.adr/` with format `NNNN-title-in-kebab-case.md`
2. Use the next available number (check existing ADRs)
3. Follow the ADR template structure:

```markdown
# N. Title

Date: YYYY-MM-DD

## Status

Proposed | Accepted | Deprecated | Superseded

## Context

What is the issue motivating this decision?

## Decision

What is the change we are proposing?

## Consequences

What becomes easier or more difficult?
```

4. Commit and push - the ADR index will be automatically updated

## Resources

- [ADR GitHub Organization](https://adr.github.io/)
- [Joel Parker Henderson's ADR Templates](https://github.com/joelparkerhenderson/architecture-decision-record)

---

*This index was automatically generated on 2026-11-30*
