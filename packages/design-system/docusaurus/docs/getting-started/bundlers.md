---
id: bundlers
title: Bundlers and Next.js
sidebar_label: Bundlers and Next.js
description: What a bundler keeps from the package, and which components a React Server Component can use.
sidebar_position: 4
---

# Bundlers and Next.js

## Bundlers

The package is ES modules, one file per component. A bundler that reads `sideEffects`, such as Vite, webpack, Rollup or esbuild, keeps only the components you import. There is nothing to configure.

| Import               | JavaScript, minified and gzipped, without React |
| -------------------- | ----------------------------------------------- |
| `Box`                | about 2 KB                                      |
| `Button`             | about 5 KB                                      |
| `Button` and `Input` | about 6 KB                                      |
| Every component      | about 26 KB                                     |

Import the components from the package name. The only other path is `/style.css`. Paths inside `dist` are not part of the API, and `exports` refuses them. The only exception is for a page [without a bundler](#without-a-bundler), on some CDNs.

The styles are one file for all components. Import it once:

```tsx
import '@grasdouble/lufa_design-system/style.css';
```

## Without a bundler

A page can load the package from a CDN, through an import map. It then needs the bundle: every component in one minified file, about 28 KB gzipped. The main entry imports one file per module, with relative paths. A CDN that serves only the paths in `exports` cannot serve them, and any other CDN gets one request for each.

The URL of the bundle depends on the CDN:

- **A CDN that reads the `cdn` condition of `exports`** serves the bundle at the package URL, as in the example below. Check that yours does: without it, the same URL gives the main entry, and nothing renders.
- **A CDN that serves files by their place in the package**: add `/dist/bundle.mjs` to the package URL, and use `/dist/style.css` for the styles.

```html
<link rel="stylesheet" href="https://cdn.example.com/@grasdouble/lufa_design-system@VERSION/style.css" />
<script type="importmap">
  {
    "imports": {
      "@grasdouble/lufa_design-system": "https://cdn.example.com/@grasdouble/lufa_design-system@VERSION",
      "react": "…",
      "react-dom": "…",
      "react/jsx-runtime": "…",
      "clsx": "…"
    }
  }
</script>
```

Your code still imports from `@grasdouble/lufa_design-system`.

- **Four modules to provide:** `react`, `react-dom`, `react/jsx-runtime` and `clsx`, as ES modules with named exports. The three React entries must share one copy of React.
- **The same version for both files:** the class names change between versions. With the `style.css` of another version, components can lose their styles.
- **One entry per page:** never load the bundle and the main entry together. Each has its own React contexts, so components from one do not see those from the other: an `Input` from one entry inside a `FormField` from the other has no `id`, and the label no longer names it.
- **Not for server components:** it is one file without `'use client'`. With Next.js or any bundler, use the main entry.

## Next.js and server components

Import the styles in the root layout:

```tsx title="app/layout.tsx"
import type { ReactNode } from 'react';

import '@grasdouble/lufa_design-system/style.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="">
      <body>{children}</body>
    </html>
  );
}
```

Every component can be written in a server component. No wrapper file is needed:

```tsx title="app/page.tsx"
import { Box, Button, Modal, Text } from '@grasdouble/lufa_design-system';

export default function Page() {
  return (
    <Box padding="default">
      <Text as="h1" variant="h1">
        Terms
      </Text>
      <Modal trigger={<Button>Read the terms</Button>} title="Terms of use">
        <Text>…</Text>
      </Modal>
    </Box>
  );
}
```

They differ in what the browser downloads:

- **Rendered on the server only:** `Accordion`, `Alert`, `AspectRatio`, `Badge`, `Bleed`, `Box`, `Breadcrumb`, `BreadcrumbItem`, `Card`, `Center`, `Cluster`, `Container`, `Divider`, `Flex`, `Grid`, `Icon`, `Label`, `Link`, `Stack`, `Text`, `VisuallyHidden`. `Icon` and the components that show one also send a small part of the icon library.
- **Client components, marked with `'use client'`:** every other component, because it has a state, a context or an event handler. `IconButton` and `Switch` render on the server, but contain a client component.
- **Functions that also run on the server:** `getContrastRatio` and the other colour helpers, `getResponsiveVisibilityClasses`, and the constants. The hooks, such as `useTheme`, need a client component.

A server component cannot pass a function. An icon of your own is an element, `<Button iconLeft={<Rocket />}>`, not a component. For `onClick`, `onOpenChange`, `getLinkProps` or a toast store, write the component in a file of yours that starts with `'use client'`:

```tsx title="app/delete-button.tsx"
'use client';

import { Button } from '@grasdouble/lufa_design-system';

export function DeleteButton({ id }: { id: string }) {
  return (
    <Button variant="danger" onClick={() => console.log(`Delete ${id}`)}>
      Delete
    </Button>
  );
}
```

### Next.js with webpack

With Turbopack, the default since Next.js 16, a page downloads only the components it uses. With `next build --webpack`, a server page that uses one client component downloads all of them, about 21 KB: Next.js lists the client components of a package before webpack removes the unused ones. Add the package to `optimizePackageImports` to avoid it:

```js title="next.config.mjs"
export default {
  experimental: {
    optimizePackageImports: ['@grasdouble/lufa_design-system'],
  },
};
```
