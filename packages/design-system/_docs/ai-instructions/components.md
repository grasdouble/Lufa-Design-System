# AI Instructions: React Components

## Context

You are creating or modifying React components for the Lufa Design System. These components must be robust, accessible, and strictly typed.

## Technology Stack

- **Framework**: React 19
- **Language**: TypeScript
- **Styling**: CSS Modules
- **Bundling**: Vite (Library Mode)

## File Structure

Each component resides in its own directory based on its category:

`packages/design-system/main/src/[category]/[ComponentName]/`

The categories are `foundation`, `content`, `feedback`, `interaction`, `overlay`, `composition`, `navigation` and `utility`.

Within each component directory:

- `[ComponentName].tsx`: Main component logic.
- `[ComponentName].module.css`: All component styles. Generated from the utilities config when there is one: do not edit it then.
- `[component-name].utilities.config.cjs`: CSS utility class definitions used by `main/scripts/generate-utilities.cjs` to produce `[ComponentName].module.css`. Add its path to `COMPONENT_CONFIGS` in this script. Some components, such as `Card`, have no config and a CSS file written by hand.
- `index.ts`: Exports the component and its types. The `index.ts` of the category exports them again.

## Coding Standards

### 1. Component Definition

- Use **functional components** with `forwardRef`.
- Use `clsx` for class name composition.
- Set `displayName` after the declaration: `Component.displayName = 'Component'`.
- **Polymorphism**: Support the `as` prop with the shared types of `main/src/utils/polymorphic.ts` (see `Badge`).
- Add `'use client'` only to the files that need the client, such as those with a hook that keeps state.

### 2. TypeScript Props

- Define explicit prop types.
- Extend the attributes of the element with `PolymorphicProps`, or `ComponentPropsWithoutRef` when there is no `as` prop.
- Use specific types over `any` or `unknown`.
- Group props logically (Visual, Content, Behavior).

### 3. Styling Rules (CSS Modules)

- **No CSS-in-JS**. Use strictly CSS Modules.
- Use **Design Tokens** (CSS variables) for all values.
  - Correct: `color: var(--lufa-semantic-ui-text-primary);`
  - Incorrect: `color: #333;`
- **Never import the token package** in a component: ESLint rejects it.
- **Single CSS file**: All styles (layout, colors, variants, interactions) live in one `[ComponentName].module.css` file.

### 4. Accessibility (a11y)

- Support keyboard navigation.
- Manage `aria-*` attributes dynamically based on state (disabled, loading, expanded).
- Ensure color contrast ratios meet WCAG AA via token selection.

### 5. Documentation (Code Comments)

- Add JSDoc comments to the Component and all Props.
- Write the accessibility contract of the component in its JSDoc, with the text `Accessibility contract:`.
- Include `@example` blocks in JSDoc for complex props.

## Template

```tsx
import type { ElementType } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { PolymorphicProps, PolymorphicPropsWithRef } from '../../utils/polymorphic';
import styles from './Component.module.css';

// ============================================
// TYPES
// ============================================

type ComponentOwnProps = {
  /**
   * Visual variant
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';

  /** Content of the component */
  children?: React.ReactNode;

  /** Custom CSS class */
  className?: string;
};

export type ComponentProps<T extends ElementType = 'div'> = PolymorphicProps<T, ComponentOwnProps>;

// ============================================
// COMPONENT
// ============================================

/**
 * Purpose of the component.
 *
 * Accessibility contract: role, keyboard behavior, and what the consumer must provide.
 */
const ComponentImpl = <T extends ElementType = 'div'>(
  { as, variant = 'primary', children, className, ...props }: ComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  const Element = (as ?? 'div') as ElementType;

  return (
    <Element
      ref={ref as React.Ref<never>}
      className={clsx(styles.root, styles[`variant-${variant}`], className)}
      {...props}
    >
      {children}
    </Element>
  );
};

export const Component = forwardRef(ComponentImpl) as (<T extends ElementType = 'div'>(
  props: PolymorphicPropsWithRef<T, ComponentOwnProps>
) => React.ReactElement) & { displayName?: string };

Component.displayName = 'Component';
```

## Checklist for Validation

- [ ] Is the ref forwarded to the rendered element?
- [ ] Are all styles using CSS Variables (tokens)?
- [ ] Is `[component-name].utilities.config.cjs` created, and listed in `COMPONENT_CONFIGS`?
- [ ] Are prop types exhaustive and commented?
- [ ] Is the `displayName` set?
- [ ] Is the new component exported from the `index.ts` of its category?
- [ ] Do `pnpm ds:main:validate:components` and `pnpm ds:all:validate:token-usage` pass?
