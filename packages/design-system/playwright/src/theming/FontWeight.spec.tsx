import { expect, test } from '@playwright/experimental-ct-react';

import { Accordion, Badge, Button, DotNav } from '@grasdouble/lufa_design-system';

/**
 * A theme sets its tokens on the element that has `data-theme`. Each level of the font-weight
 * tokens must reach the components from there.
 */
const overrides = {
  Badge: ['medium', 'primitive-typography-font-weight-medium', 'core-typography-medium-font-weight'],
  DotNav: ['medium', 'primitive-typography-font-weight-medium', 'core-typography-medium-font-weight'],
  Button: ['semibold', 'primitive-typography-font-weight-semibold', 'core-typography-strong-font-weight'],
  Accordion: ['normal', 'primitive-typography-font-weight-normal', 'core-typography-body-font-weight'],
} as const;

test.describe('Font weight theming', () => {
  for (const [name, [weight, primitive, core]] of Object.entries(overrides)) {
    for (const token of [primitive, core, `semantic-typography-font-weight-${weight}`]) {
      test(`${name} follows a theme that sets --lufa-${token}`, async ({ mount, page }) => {
        const component = await mount(
          <div>
            <Badge>Badge</Badge>
            <Button>Button</Button>
            <Accordion summary="Accordion">Content</Accordion>
            <DotNav sections={[{ id: 'a', label: 'DotNav' }]} activeId="a" onSelect={() => undefined} />
          </div>
        );
        const target = {
          Badge: component.getByText('Badge'),
          Button: component.getByRole('button', { name: 'Button' }),
          Accordion: component.locator('summary > span[aria-hidden]'),
          DotNav: component.getByText('DotNav'),
        }[name as keyof typeof overrides];
        await expect(target).not.toHaveCSS('font-weight', '900');

        await page.evaluate(
          (property) => document.documentElement.style.setProperty(property, '900'),
          `--lufa-${token}`
        );
        await expect(target).toHaveCSS('font-weight', '900');
      });
    }
  }
});
