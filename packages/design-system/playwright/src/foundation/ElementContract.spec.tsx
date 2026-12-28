import { expect, test } from '@playwright/experimental-ct-react';

import * as designSystem from '@grasdouble/lufa_design-system';

import { ElementContractHarness, HiddenHarness } from './ElementContract.harness';

/** Component, its default tag, and another tag it accepts. */
const SUBJECTS = [
  ['AspectRatio', 'div', 'figure'],
  ['Badge', 'span', 'label'],
  ['Bleed', 'div', 'section'],
  ['Box', 'div', 'section'],
  ['Button', 'button', 'a'],
  ['Card', 'div', 'section'],
  ['Center', 'div', 'section'],
  ['Cluster', 'div', 'ul'],
  ['Container', 'div', 'main'],
  ['Divider', 'hr', 'div'],
  ['Flex', 'div', 'nav'],
  ['Grid', 'div', 'ul'],
  ['Icon', 'span', 'i'],
  ['Label', 'label', 'span'],
  ['Link', 'a', 'button'],
  ['Stack', 'div', 'ul'],
  ['Text', 'p', 'h2'],
  ['VisuallyHidden', 'span', 'div'],
] as const;

test.describe('Element contract', () => {
  for (const [name, defaultTag, as] of SUBJECTS) {
    test(`${name} renders the requested element with the props of its consumer`, async ({ mount }) => {
      const component = await mount(<ElementContractHarness name={name} as={as} />);
      const custom = component.getByTestId('custom');

      await expect(component.getByTestId('default')).toHaveJSProperty('tagName', defaultTag.toUpperCase());
      await expect(custom).toHaveJSProperty('tagName', as.toUpperCase());
      await expect(custom).toHaveAttribute('id', 'custom');
      await expect(custom).toHaveAttribute('aria-label', 'Custom');
      await expect(custom).toHaveText(['Divider', 'Icon'].includes(name) ? '' : 'Content');

      await custom.evaluate((element: HTMLElement) => element.click());
      await expect(component.getByTestId('clicked')).toHaveText('the ref element');

      // The class name and the style of the consumer add to the styles of the component, without replacing any.
      const changes = await custom.evaluate((element) => {
        const styles = getComputedStyle(element);
        const plain = getComputedStyle(element.parentElement!.querySelector('[data-testid="plain"]')!);
        return [...styles]
          .filter((property) => styles.getPropertyValue(property) !== plain.getPropertyValue(property))
          .map((property) => `${property}: ${styles.getPropertyValue(property)}`);
      });
      expect(changes).toEqual(['opacity: 0.5', 'outline-offset: 3px']);
    });
  }
});

test('Every component is removed from the layout by the native hidden attribute', async ({ mount }) => {
  const component = await mount(<HiddenHarness />);
  const subjects = await component.locator('section').evaluateAll((sections) =>
    sections.map((section) => {
      const element = section.querySelector('[hidden]');
      return {
        name: section.dataset.name!,
        display: element ? getComputedStyle(element).display : 'no hidden element',
      };
    })
  );
  expect(subjects.filter(({ display }) => display !== 'none')).toEqual([]);

  // A component added to the package must be added to the harness too. Portal renders no element of its own, and
  // Toaster and Tooltip take no native prop.
  const components = Object.keys(designSystem).filter(
    (name) => /^[A-Z][a-z]/.test(name) && !['Portal', 'Toaster', 'Tooltip'].includes(name)
  );
  expect(components.filter((name) => !subjects.some((subject) => subject.name === name))).toEqual([]);
});
