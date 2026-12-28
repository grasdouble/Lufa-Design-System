import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const tsxCli = fileURLToPath(import.meta.resolve('tsx/cli'));
const cliPath = fileURLToPath(new URL('../cli.ts', import.meta.url));

function runCli(args: string[], cwd: string) {
  return spawnSync(process.execPath, [tsxCli, cliPath, ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 5_000,
  });
}

describe('CLI behavior', () => {
  it('fails fast outside a TTY when an output name is omitted', () => {
    const result = runCli(['theme-template'], mkdtempSync(join(tmpdir(), 'lufa-cli-')));

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--output-name');
    expect(result.error).toBeUndefined();
  });

  it.each(['../outside', 'nested/file', 'two words', ' theme ', '   '])('rejects the unsafe output name %j', (name) => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const result = runCli(['theme-template', '--output-name', name], cwd);
    expect(result.status).toBe(2);
  });

  it('refuses overwrites unless --force is passed', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const outputPath = join(cwd, 'theme.css');
    writeFileSync(outputPath, 'original', 'utf-8');

    const refused = runCli(['theme-template', '--output-name', 'theme'], cwd);
    expect(refused.status).toBe(2);
    expect(readFileSync(outputPath, 'utf-8')).toBe('original');

    const forced = runCli(['theme-template', '--output-name', 'theme', '--force'], cwd);
    expect(forced.status).toBe(0);
    expect(readFileSync(outputPath, 'utf-8')).not.toBe('original');
  });

  it('rejects mutually exclusive validation selectors', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const file = join(cwd, 'theme.css');
    writeFileSync(file, ':root {}', 'utf-8');

    const result = runCli(['theme-validate', file, '--a11y', '--format'], cwd);

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('cannot be used with option');
  });

  it('rejects a completeness level when the selected check does not use it', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const file = join(cwd, 'theme.css');
    writeFileSync(file, ':root {}', 'utf-8');

    const result = runCli(['theme-validate', file, '--format', '--level', 'advanced'], cwd);

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('cannot be used with option');
  });

  it('rejects a positional file combined with --dir', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const file = join(cwd, 'theme.css');
    writeFileSync(file, ':root {}', 'utf-8');

    const result = runCli(['theme-validate', file, '--dir', cwd], cwd);

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('either');
  });

  it('preserves success and validation-failure exit codes', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const validFile = join(cwd, 'valid.css');
    const invalidFile = join(cwd, 'invalid.css');
    writeFileSync(validFile, ':root { --lufa-color-test: #fff; }', 'utf-8');
    writeFileSync(invalidFile, ':root { --lufa-color-test: nope; }', 'utf-8');

    expect(runCli(['theme-validate', validFile, '--format'], cwd).status).toBe(0);
    expect(runCli(['theme-validate', invalidFile, '--format'], cwd).status).toBe(1);
  });

  it.each(['starter', 'extended', 'advanced'])('gives no theme warning for a fresh %s template', (level) => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    runCli(['theme-template', level, '--output-name', 'theme'], cwd);

    const result = runCli(['theme-validate', 'theme.css', '--level', level], cwd);

    expect(result.status).toBe(0);
    expect(result.stdout).not.toMatch(/has no effect|hard to read/);
  });

  it('warns about lost overrides and faint disabled text without changing the exit code', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    const file = join(cwd, 'theme.css');
    runCli(['theme-template', '--output-name', 'theme'], cwd);
    const token = '--lufa-core-color-neutral-text-disabled';
    const [light, dark, ...rest] = readFileSync(file, 'utf-8').split(new RegExp(`${token}: [^;]+;`));
    // Faint in light mode, and missing in dark mode, where the default theme then wins.
    writeFileSync(file, `${light}${token}: #eeeeee;${dark}${rest.join(`${token}: #ffffff;`)}`, 'utf-8');

    const result = runCli(['theme-validate', file], cwd);

    expect(result.stdout).toContain(`[dark] ${token} (line`);
    expect(result.stdout).toMatch(/text-disabled on .*background-disabled — 1\.\d+:1 .*under 3:1/);
    expect(result.status).toBe(0);
    expect(runCli(['theme-validate', file, '--a11y'], cwd).status).toBe(0);
    expect(runCli(['theme-validate', file, '--completeness'], cwd).stdout).toContain(`[dark] ${token} (line`);
  });

  it('validates directory files in deterministic name order', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lufa-cli-'));
    writeFileSync(join(cwd, 'z-last.css'), ':root {}', 'utf-8');
    writeFileSync(join(cwd, 'a-first.css'), ':root {}', 'utf-8');

    const output = execFileSync(process.execPath, [tsxCli, cliPath, 'theme-validate', '--format', '--dir', cwd], {
      cwd,
      encoding: 'utf-8',
    });

    expect(output.indexOf('a-first.css')).toBeLessThan(output.indexOf('z-last.css'));
  });
});
