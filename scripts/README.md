# Scripts

This directory contains utility scripts for the Lufa project.

## ci-auth.test.mjs

**Purpose**: Checks the authentication and the permissions of the GitHub Actions workflows.

```bash
pnpm test:ci-auth
```

The `global-tools-lint.yml` workflow runs it on each pull request.

---

## validate-ai-docs.sh

**Purpose**: Validates the canonical agent instructions and any optional tool-specific instruction files.

**Usage**:

```bash
# Validate repository instructions
pnpm validate:docs

# Run validator regression tests
pnpm validate:docs:test
```

**What it validates**:

1. **Canonical instructions**
   - Requires `AGENTS.md`
   - Verifies generated shared-rule markers and repository-specific validation, testing, accessibility, and component sections
   - Checks the root `pnpm all:lint`, `pnpm all:build`, and `pnpm all:typecheck` commands
   - Requires optional `CLAUDE.md` and `.github/copilot-instructions.md` files to reference `AGENTS.md`

2. **YAML frontmatter validity**
   - Checks `.instructions.md` files for unsupported YAML fields
   - GitHub Copilot only supports: `description`, `applyTo`, `name`
   - Warns if other fields are present

3. **Markdown links**
   - Validates all relative markdown links point to existing files
   - Checks the canonical, optional, and path-specific instruction files

4. **File sizes**
   - Warns when an instruction file exceeds 800 lines and should move supporting guidance elsewhere

5. **Optional config**
   - Requires `config.toml` to reference `AGENTS.md` when that optional file exists

**Exit codes**:

- `0`: All validations passed (may have warnings)
- `1`: Validation failed with errors

**CI Integration**:

The script runs automatically via GitHub Actions:

- On pull requests that modify the agent instructions or `validate-ai-docs.sh`
- On pushes to `main` that modify the same files
- Can be triggered manually via workflow_dispatch

See [.github/workflows/validate-docs.yml](../.github/workflows/validate-docs.yml)

**Common errors and fixes**:

| Error                                  | Fix                                                             |
| -------------------------------------- | --------------------------------------------------------------- |
| `AGENTS.md` is required                | Restore or generate the repository's canonical instruction file |
| Required marker, section, or command   | Restore the missing contract in `AGENTS.md`                     |
| Optional instructions lack a reference | Link the tool-specific file back to canonical `AGENTS.md`       |
| Broken markdown link                   | Fix the relative path or restore the linked file                |
| Unsupported YAML field                 | Remove unsupported fields from `.instructions.md` frontmatter   |

**Maintenance**:

When adding new critical information to AI documentation:

1. Update canonical `AGENTS.md`
2. Keep optional tool-specific files linked to `AGENTS.md`
3. Update `validate-ai-docs.test.sh` before changing validator behavior
4. Run `pnpm validate:docs:test` and `pnpm validate:docs`

**Related documentation**:

- [AGENTS.md](../AGENTS.md) - Primary AI documentation
- [.github/copilot-instructions.md](../.github/copilot-instructions.md) - GitHub Copilot instructions

---

## Scripts of the Packages

Each package has its own scripts:

- Tokens, with their validator: [packages/design-system/tokens/scripts](../packages/design-system/tokens/scripts/README.md). `pnpm ds:tokens:validate:tokens` runs `tokens/build/validators/token-consistency.js`
- Snapshot compression: [Snapshot Compression](../packages/design-system/playwright/_docs/snapshot-compression.md)
