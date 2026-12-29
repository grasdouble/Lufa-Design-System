# Architecture Decision Records (ADRs)

**Last Updated:** 2026-12-29  
**Total ADRs:** 14  
**Implemented:** 14 | **Deprecated:** 0 | **Accepted:** 0

## About This Index

This directory contains all Architecture Decision Records (ADRs) for the Lufa Design System. Each ADR documents a significant architectural decision, including the context, the decision made, and the consequences.

**📊 [View Architecture Overview](../architecture.md)** - Complete architecture documentation

**📝 Note:** All ADR filenames include UPPERCASE status for easier navigation: `ADR-{number}-{STATUS}-{short-name}.md`

## What are ADRs?

Architecture Decision Records (ADRs) document important architectural decisions made in the Lufa Design System. Each ADR describes the context, the decision made, and the consequences of that decision.

## Index of ADRs

### Theme & Mode System

| ADR                                                              | Status         | Title                            | Description                                                                                                | Date       | Impact   |
| ---------------------------------------------------------------- | -------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------- | -------- |
| [ADR-001](./ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)   | ✅ Implemented | Separation of Modes and Themes   | Distinguishes `data-mode` (accessibility) from `data-theme` (branding)                                     | 2026-01-26 | Critical |
| [ADR-002](./ADR-002-IMPLEMENTED-html-attributes-naming.md)       | ✅ Implemented | HTML Attribute Naming Convention | Defines HTML attribute naming for theme/mode application                                                   | 2026-01-26 | High     |
| [ADR-003](./ADR-003-IMPLEMENTED-high-contrast-token-strategy.md) | ✅ Implemented | High-Contrast Token Strategy     | Defines the high-contrast values; amended 2026-12-28: black page, with minimum contrast by type of content | 2026-01-26 | High     |

### Token Architecture

| ADR                                                                               | Status         | Title                                         | Description                                                                                                                                    | Date       | Impact   |
| --------------------------------------------------------------------------------- | -------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------- |
| [ADR-004](./ADR-004-IMPLEMENTED-alpha-opacity-token-architecture.md)              | ✅ Implemented | Alpha/Opacity Token Architecture              | Adds alpha/opacity tokens for transparent colors and overlays                                                                                  | 2026-01-26 | Medium   |
| [ADR-007](./ADR-007-IMPLEMENTED-zero-value-token-handling.md)                     | ✅ Implemented | Zero-Value Token Handling                     | Fixes bug where `space-0` was 4px instead of 0px                                                                                               | 2026-01-26 | Medium   |
| [ADR-011](./ADR-011-IMPLEMENTED-token-architecture-primitives-immutable.md)       | ✅ Implemented | Immutable Primitives Principle                | Establishes immutable primitives; amended 2026-12-29: levels are primitive, core, semantic and component, and themes also override core tokens | 2026-01-27 | Critical |
| [ADR-013](./ADR-013-IMPLEMENTED-token-metadata-simplification.md)                 | ✅ Implemented | Token Metadata Simplification                 | Simplifies token metadata via convention over configuration; supersedes ADR-011 metadata; amended 2026-12-29: `themeable` and `themeLevel`     | 2026-02-24 | High     |
| [ADR-014](./ADR-014-IMPLEMENTED-semantic-primitive-direct-reference-exception.md) | ✅ Implemented | Semantic-Primitive Direct Reference Exception | Allows direct semantic-to-primitive references for non-color scales                                                                            | 2026-03-01 | —        |

### Responsive Design

| ADR                                                                 | Status         | Title                           | Description                                                                                                                        | Date       | Impact |
| ------------------------------------------------------------------- | -------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------ |
| [ADR-005](./ADR-005-IMPLEMENTED-breakpoint-token-strategy.md)       | ✅ Implemented | Breakpoint Token Strategy       | Defines 6 breakpoints (xs, sm, md, lg, xl, 2xl) for responsive design                                                              | 2026-01-26 | High   |
| [ADR-006](./ADR-006-IMPLEMENTED-responsive-spacing-architecture.md) | ✅ Implemented | Responsive Spacing Architecture | Implements hybrid spacing approach (fixed, breakpoint and fluid tokens); amended 2026-12-29: the consumer writes the media queries | 2026-01-26 | High   |
| [ADR-008](./ADR-008-IMPLEMENTED-responsive-typography-strategy.md)  | ✅ Implemented | Responsive Typography Strategy  | Implements fluid typography using CSS clamp() for sizes 2xl-5xl                                                                    | 2026-01-26 | High   |

### Typography

| ADR                                                                   | Status         | Title                             | Description                                                                | Date       | Impact |
| --------------------------------------------------------------------- | -------------- | --------------------------------- | -------------------------------------------------------------------------- | ---------- | ------ |
| [ADR-009](./ADR-009-IMPLEMENTED-letter-spacing-token-architecture.md) | ✅ Implemented | Letter-Spacing Token Architecture | Adds 5 letter-spacing tokens (tighter to wider) for typography fine-tuning | 2026-01-26 | Low    |
| [ADR-010](./ADR-010-IMPLEMENTED-extended-type-scale-strategy.md)      | ✅ Implemented | Extended Type Scale Strategy      | Extends type scale with 6xl, 7xl, 8xl fluid tokens (+510 bytes)            | 2026-01-26 | Medium |

### Component Architecture

| ADR                                                                       | Status         | Title                               | Description                                                                                       | Date       | Impact |
| ------------------------------------------------------------------------- | -------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------- | ---------- | ------ |
| [ADR-012](./ADR-012-IMPLEMENTED-foundation-component-naming-and-scope.md) | ✅ Implemented | Foundation Component Naming & Scope | Establishes `Cluster` naming (vs Wrap) and promotes Bleed to medium-priority foundation component | 2026-02-07 | High   |

## Critical ADRs for New Contributors

If you're new to the design system, start with these critical ADRs:

1. **[ADR-011: Immutable Primitives Principle](./ADR-011-IMPLEMENTED-token-architecture-primitives-immutable.md)** ⭐  
   **Foundation:** Understand why primitives never change and how theming works at the core, semantic and component levels.

2. **[ADR-013: Token Metadata Simplification](./ADR-013-IMPLEMENTED-token-metadata-simplification.md)** ⭐  
   **Token Architecture:** Understand the current metadata conventions, with `themeable` and `themeLevel` (supersedes ADR-011 metadata rules).

3. **[ADR-001: Separation of Modes and Themes](./ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)** ⭐  
   **Theming:** Understand the distinction between `data-mode` (accessibility) and `data-theme` (branding).

4. **[ADR-012: Foundation Component Naming & Scope](./ADR-012-IMPLEMENTED-foundation-component-naming-and-scope.md)**  
   **Components:** Learn the `Cluster` naming convention and the foundation component roadmap (AspectRatio, Cluster, Bleed).

5. **[ADR-005: Breakpoint Token Strategy](./ADR-005-IMPLEMENTED-breakpoint-token-strategy.md)**  
   **Responsive:** Learn the 6-breakpoint system for responsive design.

6. **[ADR-008: Responsive Typography Strategy](./ADR-008-IMPLEMENTED-responsive-typography-strategy.md)**  
   **Typography:** Learn how fluid typography works with CSS clamp().

## ADR Status Definitions

- **👍🏻 Accepted** - Decision approved but not yet fully implemented (0 ADRs)
- **✅ Implemented** - Decision implemented and in production (14 ADRs)
- **🚧 Proposed** - Under review
- **❌ Rejected** - Decision rejected
- **⚠️ Deprecated** - Decision superseded by a newer ADR (0 ADRs)

## How to Propose a New ADR

1. Copy an existing ADR as template
2. Number your ADR (next available number: ADR-015)
3. Use the naming format: `ADR-{number}-PROPOSED-{short-name}.md` (start with "PROPOSED" status in UPPERCASE)
4. Fill in the Context, Decision, and Consequences sections
5. Submit for review via pull request
6. Once approved, rename to `ADR-{number}-ACCEPTED-{short-name}.md`
7. After implementation, rename to `ADR-{number}-IMPLEMENTED-{short-name}.md`
8. Add to this index

## ADR Template Structure

Each ADR should follow this structure:

```markdown
# ADR-{number}: {Title}

**Status:** Proposed | Accepted | Implemented | Rejected | Deprecated  
**Date:** YYYY-MM-DD  
**Deciders:** Architecture Team  
**Context:** {Subject/Project}

## Context

Why this decision is needed...

## Decision

What we decided...

## Rationale

Why this decision was made...

## Consequences

### Positive

### Negative

## Alternatives Considered

What else we looked at...

## References

Related docs, standards, etc.
```

## Related Documentation

- [Architecture Overview](../architecture.md) - Complete architecture documentation
- [Token Architecture](../../tokens/_docs/ARCHITECTURE.md) - Token system overview
- [Theme Usage](../../themes/README.md) - How themes and modes are applied

## Archive Note

**Historical ADRs:** Prior to 2026-01-26, ADRs were stored in `_bmad-output/archive/adrs/`. These have been migrated to this directory for easier access and maintenance. The archive remains as a reference for development history.
