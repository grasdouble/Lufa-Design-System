# Snapshot Compression

Two scripts compress the PNG snapshots with [oxipng](https://github.com/shssoichiro/oxipng), without loss of quality.

## Scripts

| Script                                    | When                                                                                                         | Files                   | Without `oxipng`          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------- | ------------------------- |
| `scripts/compress-snapshots-precommit.sh` | At each commit, through `lint-staged`                                                                        | The staged snapshots    | Prints a warning, exits 0 |
| `scripts/compress-snapshots-manual.sh`    | `pnpm compress-snapshots`, and after `pnpm test-ct:update-snapshots` or `pnpm docker:update-snapshots-linux` | All of `__snapshots__/` | Stops with an error       |

Both use the same options: level 3 (`-o 3`), `--strip safe` to remove the metadata that does not change the image, and `--preserve` to keep the attributes of the file.

## Installation

```bash
# macOS (Homebrew)
brew install oxipng

# Rust (cargo)
cargo install oxipng

# Check
oxipng --version
```

## Typical Workflows

From `packages/design-system/playwright`.

**Update one component:**

```bash
pnpm test-ct src/interaction/Button.spec.tsx --update-snapshots=all
git add __snapshots__/src/interaction/Button.spec.tsx-snapshots/
git commit -m "test: update Button snapshots"
# The pre-commit hook compresses the staged files
```

**Update all the snapshots:**

```bash
pnpm test-ct:update-snapshots  # Updates, then compresses
git add __snapshots__/
git commit -m "test: update snapshots"
```

## On CI

The `update-linux-snapshots` job of `ds-tools-playwright-ct.yml` installs `oxipng` and runs `pnpm ds:playwright:compress-snapshots`. See [Automated snapshot updates](./snapshot-update.md).
