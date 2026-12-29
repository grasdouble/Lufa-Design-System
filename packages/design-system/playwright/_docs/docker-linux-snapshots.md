# Generating Linux Snapshots with Docker

How to create the Linux versions of the snapshots on another system, such as macOS.

## Why Linux Snapshots?

Each system draws text differently, so Playwright keeps one file per system. The name ends with it:

- **macOS**: `button-all-variants-chromium-light-darwin.png`
- **Linux**: `button-all-variants-chromium-light-linux.png`

A run compares the components with the files of its own system. CI runs on Linux, so it needs the `-linux` files.

## Choose Your Method

**The [`snapshot-update` label](./snapshot-update.md) is the simplest one.** CI creates the files on the machine type that compares them, compresses them and pushes the commit.

The Docker script is for a check on your machine, before you push.

## Usage

```bash
# From the repository root
pnpm ds:playwright:docker:update-snapshots-linux

# Or from the Playwright package
pnpm docker:update-snapshots-linux
```

### Prerequisites

- Docker, installed and running
- Network access. The container installs the dependencies from the registries at each run
- The pnpm version of `.tool-versions`, to start the script. `bash packages/design-system/playwright/scripts/docker-update-snapshots-linux.sh` starts it without pnpm

## What the Script Does

`scripts/docker-update-snapshots-linux.sh`:

1. Pulls the official Playwright image, `mcr.microsoft.com/playwright:v<version>-noble`. The version is the one of `@playwright/experimental-ct-react` in `package.json`
2. Mounts the repository in the container
3. Installs the pnpm version of `.tool-versions`, then the dependencies
4. Builds tokens, then main
5. Runs `pnpm test-ct:update-snapshots`: the tests with `--update-snapshots=all`, then the compression

The tests write the snapshots directly in your local `__snapshots__/` folder.

The Node.js version is the one of the image. The script prints the one of `.tool-versions`, but does not install it.

### Compression

`pnpm test-ct:update-snapshots` ends with a compression that needs `oxipng`. The Playwright image does not contain it, and the script does not install it. So the script ends with this error, even when all the tests pass:

```
❌ oxipng is not installed. Install it with:
```

The new snapshots are already in `__snapshots__/`, not compressed. Compress them on your machine, with `oxipng` installed:

```bash
pnpm ds:playwright:compress-snapshots
```

Read the output before this error: if a test failed, its problem comes first.

### Files Outside `__snapshots__/`

- `tokens/dist/` and `main/dist/` are built again, in your local folders
- Docker volumes keep the Linux `node_modules` of the root, `playwright`, `main` and `tokens` out of your folders. The other packages have no volume: the container installs their dependencies in your local folders. Run `pnpm install` after the script

## Complete Example

```bash
# 1. Update the macOS snapshots (this also compresses them)
pnpm ds:playwright:update-snapshots

# 2. Create the Linux snapshots. The script stops at the compression
pnpm ds:playwright:docker:update-snapshots-linux

# 3. Compress the new files, then restore the local dependencies
pnpm ds:playwright:compress-snapshots
pnpm install

# 4. Review and commit
git status
git add packages/design-system/playwright/__snapshots__/
git commit -m "test: update snapshots"
```

## Differences with CI

[`ds-tools-playwright-ct.yml`](../../../../.github/workflows/ds-tools-playwright-ct.yml) does not use the Playwright image:

|              | CI                               | Docker script         |
| ------------ | -------------------------------- | --------------------- |
| **System**   | `ubuntu-latest` runner           | Ubuntu Noble image    |
| **Node.js**  | `.tool-versions`                 | Version of the image  |
| **Browsers** | `playwright install --with-deps` | Included in the image |
| **Fonts**    | Fonts of the runner              | Fonts of the image    |

A snapshot of the container can therefore differ from the one of CI. When CI reports a difference, use the label.

## Troubleshooting

### "No version is set for command pnpm"

asdf does not have the pnpm version of `.tool-versions`. Install it from the repository root, or start the script with `bash`:

```bash
asdf install pnpm
```

### "Docker daemon is not running"

Start Docker, then run the script again.

### "manifest not found"

The registry has no image for the Playwright version of `package.json`. The [list of tags](https://mcr.microsoft.com/v2/playwright/tags/list) shows the available ones.

### "You installed esbuild for another platform"

A `node_modules` folder has the files of another system. On your machine, run `pnpm install`.

## Related Documentation

- [Playwright README](../README.md)
- [Automated snapshot updates](./snapshot-update.md)
- [Snapshot compression](./snapshot-compression.md)
- [Playwright Docker documentation](https://playwright.dev/docs/docker)
