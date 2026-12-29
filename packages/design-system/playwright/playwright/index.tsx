import { useEffect } from 'react';
import { afterMount, beforeMount } from '@playwright/experimental-ct-react/hooks';

import '@grasdouble/lufa_design-system/style.css';

// Playwright does not wait for React, which renders in a later task: on a busy machine, a test could press a key in a
// page that was still empty. With these hooks, `mount` returns once the component is rendered and its effects have run,
// or once React has reported that it cannot render.
let rendered: Promise<void>;
beforeMount(({ App }) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  rendered = promise;
  window.addEventListener('error', () => resolve(), { once: true });
  const Mounted = () => {
    useEffect(() => resolve(), []);
    return <App />;
  };
  return Promise.resolve(<Mounted />);
});
afterMount(() => rendered);

// Apply default theme attribute so CSS custom properties under [data-theme]
// resolve correctly. An empty string matches the [data-theme] selector used
// by the design system token cascade (same behaviour as Storybook default).
document.documentElement.setAttribute('data-theme', '');

// Bridge prefers-color-scheme (set by Playwright's colorScheme option)
// to data-mode attribute (used by the design system token selectors).
const mql = window.matchMedia('(prefers-color-scheme: dark)');
const applyMode = () => {
  document.documentElement.setAttribute('data-mode', mql.matches ? 'dark' : 'light');
};
applyMode();
mql.addEventListener('change', applyMode);

// Without a GPU, WebKit needs seconds for each frame of a blurred page, as behind a Modal. No screenshot uses WebKit.
if (navigator.vendor.startsWith('Apple')) {
  document.documentElement.style.setProperty('--lufa-component-modal-backdrop-blur', 'none');
}
