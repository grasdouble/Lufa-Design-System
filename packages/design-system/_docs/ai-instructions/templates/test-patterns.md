# AI Code Patterns: Playwright Tests

## Usage

Copy these patterns exactly. Replace `[Component]` and values accordingly.

## PATTERN: BASIC_RENDER

Standard mount test using experimental-ct-react.

```typescript
import { test, expect } from '@playwright/experimental-ct-react';
import { [Component] } from '@grasdouble/lufa_design-system';

test.describe('[Component]', () => {
  test('should render correctly', async ({ mount }) => {
    const component = await mount(<[Component]>Content</[Component]>);
    await expect(component).toBeVisible();
    await expect(component).toHaveText('Content');
  });
});
```

## PATTERN: VISUAL_REGRESSION

One snapshot with all the variants. Keep the name `Visual Regression`: the `chromium-dark` project selects the tests with it.

```typescript
test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <div style={{ padding: '32px', background: 'var(--lufa-semantic-ui-background-page)' }}>
        <[Component] variant="primary" />
        <div style={{ height: 10 }} />
        <[Component] variant="secondary" />
      </div>
    );
    await expect(component).toHaveScreenshot('[component]-all-variants.png');
  });
});
```

## PATTERN: ACCESSIBILITY (AXE)

Automated check with axe, in every mode of the default theme.

```typescript
import { expectAccessibleInEveryMode } from '../support/contrast';

test('should have no axe violation in any mode', async ({ mount, page }) => {
  await mount(<[Component]>Accessible Content</[Component]>);
  await expectAccessibleInEveryMode(page);
});
```

## PATTERN: INTERACTION_STATE

Testing interactive states (hover, focus, disabled).

```typescript
test('should not call the handler when disabled', async ({ mount }) => {
  let clicks = 0;
  const component = await mount(<[Component] disabled onClick={() => (clicks += 1)} />);

  await component.click({ force: true });
  expect(clicks).toBe(0);
  await expect(component).toBeDisabled();
});
```
