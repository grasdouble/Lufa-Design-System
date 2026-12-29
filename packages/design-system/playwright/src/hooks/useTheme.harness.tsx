import { useEffect, useRef, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';

import type { UseThemeOptions } from '@grasdouble/lufa_design-system';
import { useTheme, useThemeMode } from '@grasdouble/lufa_design-system';

export function ThemeHarness({ options }: { options?: UseThemeOptions }) {
  const theme = useTheme(options);

  return (
    <div>
      <output data-testid="theme">{theme.theme}</output>
      <output data-testid="mode">{theme.mode}</output>
      <output data-testid="effective-mode">{theme.effectiveMode}</output>
      <button type="button" onClick={() => theme.setTheme('ocean')}>
        Ocean
      </button>
      <button type="button" onClick={() => theme.setMode('dark')}>
        Dark
      </button>
      <button type="button" onClick={() => theme.setMode('auto')}>
        Auto
      </button>
    </div>
  );
}

export function SharedThemeHarness() {
  const theme = useTheme();
  const legacyMode = useThemeMode();

  return (
    <div>
      <output data-testid="theme-mode">{theme.mode}</output>
      <output data-testid="legacy-mode">{legacyMode.mode}</output>
      <button type="button" onClick={() => legacyMode.setMode('dark')}>
        Legacy dark
      </button>
      <button type="button" onClick={() => legacyMode.setMode('high-contrast')}>
        Legacy contrast
      </button>
    </div>
  );
}

export function OrderedThemeOptionsHarness() {
  const theme = useTheme();
  const legacyMode = useThemeMode({ autoDetect: false, defaultMode: 'dark' });

  return (
    <div>
      <output data-testid="theme-mode">{theme.mode}</output>
      <output data-testid="legacy-mode">{legacyMode.mode}</output>
      <output data-testid="legacy-prefers-dark">{String(legacyMode.systemPrefersDark)}</output>
      <output data-testid="legacy-prefers-contrast">{String(legacyMode.systemPrefersContrast)}</output>
    </div>
  );
}

export function OrderedThemeStorageHarness() {
  const theme = useTheme();
  const legacyMode = useThemeMode({ storageKey: 'custom-mode' });

  return (
    <div>
      <output data-testid="theme-mode">{theme.mode}</output>
      <output data-testid="legacy-mode">{legacyMode.mode}</output>
    </div>
  );
}

export function OrderedThemeNameStorageHarness() {
  const primaryTheme = useTheme({ storageKey: 'primary-theme' });
  const secondaryTheme = useTheme({ storageKey: 'secondary-theme' });

  return (
    <div>
      <output data-testid="primary-theme">{primaryTheme.theme}</output>
      <output data-testid="secondary-theme">{secondaryTheme.theme}</output>
    </div>
  );
}

function ThemeOutput() {
  const { theme, mode, effectiveMode } = useTheme({ defaultTheme: 'ocean', defaultMode: 'light' });
  return <output data-testid="hydrated">{`${theme} ${mode} ${effectiveMode}`}</output>;
}

/** Hydrates server markup in its own root and reports what React had to repair. */
export function ThemeHydrationHarness({ serverHtml }: { serverHtml: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const host = hostRef.current!;
    host.innerHTML = serverHtml;
    const root = hydrateRoot(host, <ThemeOutput />, {
      onRecoverableError: (error) =>
        setErrors((current) => [...current, error instanceof Error ? error.message : String(error)]),
    });
    return () => root.unmount();
  }, [serverHtml]);

  return (
    <div>
      <div ref={hostRef} />
      <output data-testid="hydration-errors">{errors.length === 0 ? 'none' : errors.join(' | ')}</output>
    </div>
  );
}
