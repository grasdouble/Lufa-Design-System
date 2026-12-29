# AI Instructions: Testing (Playwright)

## Context

You are writing automated tests for the Lufa Design System components. We use Playwright for component testing, visual regression, and accessibility audits.

## File Structure

- **Location**: `packages/design-system/playwright/src/[category]/`, with the categories of `main/src/`
- **Naming**: `[ComponentName].spec.tsx`

## Rules for Testing

### 1. Test Coverage Requirements

Every component MUST have:

- **Mount Tests**: Verify the component renders without errors.
- **Interaction Tests**: Verify clicks, keyboard navigation, and state changes.
- **Visual Regression**: One snapshot with all the variants, in a `Visual Regression` block.
- **Accessibility**: Automated axe checks, in the light, dark and high-contrast modes.

### 2. Implementation Standards

#### Basic Setup

```tsx
import { expect, test } from '@playwright/experimental-ct-react';

import { Component } from '@grasdouble/lufa_design-system';

test.describe('Component', () => {
  test('should render correctly', async ({ mount }) => {
    const component = await mount(<Component>Content</Component>);
    await expect(component).toBeVisible();
  });
});
```

#### Visual Regression

Keep one snapshot for each component, with all its variants. Add another one only for a state that this overview cannot show (`playwright/AGENTS.md`).

Put it in a block named `Visual Regression`: the `chromium-dark` project runs only the tests with this name.

```tsx
test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <div style={{ padding: '32px', background: 'var(--lufa-semantic-ui-background-page)' }}>
        <Component variant="primary" />
        <Component variant="secondary" />
      </div>
    );
    await expect(component).toHaveScreenshot('component-all-variants.png');
  });
});
```

#### Accessibility (A11y)

Use the helper of `playwright/src/support/contrast.ts`. It runs axe in every mode of the default theme.

```tsx
import { expectAccessibleInEveryMode } from '../support/contrast';

test('should have no axe violation in any mode', async ({ mount, page }) => {
  await mount(<Component>Content</Component>);
  await expectAccessibleInEveryMode(page);
});
```

### 3. Locator Strategy

- **Prioritize Accessibility Roles**: `getByRole('button', { name: 'Save' })`
- **Avoid**: CSS selectors dependent on internal structure (e.g., `div > span:nth-child(2)`).

## 4. Code Patterns (Reference)

For standard test structures (Visual Regression, Axe A11y, Interaction), **READ AND COPY** patterns from:
`packages/design-system/_docs/ai-instructions/templates/test-patterns.md`

## Checklist for Validation

- [ ] Is the test file located in the `playwright/src` directory (NOT inside the component folder)?
- [ ] Is there one snapshot with all the variants, in a `Visual Regression` block?
- [ ] Is an accessibility check included?
- [ ] Are interactions (click, focus) tested?
