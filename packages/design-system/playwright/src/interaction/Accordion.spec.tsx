import type { CSSProperties } from 'react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Accordion } from '@grasdouble/lufa_design-system';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { ControlledAccordionHarness } from './Accordion.harness';

test.describe('Accordion', () => {
  test('reveals its content with the pointer, Enter and Space, and reports each change', async ({ mount, page }) => {
    let toggles = 0;
    const component = await mount(
      <Accordion
        summary="Question"
        onToggle={() => {
          toggles += 1;
        }}
      >
        Answer
      </Accordion>
    );
    const summary = component.locator('summary');
    const content = component.getByText('Answer');
    await expect(component).toHaveJSProperty('tagName', 'DETAILS');
    await expect(content).toBeHidden();

    await summary.click();
    await expect(content).toBeVisible();
    await expect.poll(() => toggles).toBe(1);

    await page.keyboard.press('Enter');
    await expect(content).toBeHidden();
    await expect.poll(() => toggles).toBe(2);

    await page.keyboard.press('Space');
    await expect(content).toBeVisible();
    await expect.poll(() => toggles).toBe(3);
  });

  test('stays in sync with a parent that controls it', async ({ mount }) => {
    const component = await mount(<ControlledAccordionHarness />);
    const toggle = component.getByRole('button', { name: 'Toggle' });
    const state = component.getByTestId('state');
    const content = component.getByText('Answer');
    await expect(content).toBeHidden();

    await toggle.click();
    await expect(content).toBeVisible();
    await expect(state).toHaveText('open');

    await component.getByText('Question').click();
    await expect(content).toBeHidden();
    await expect(state).toHaveText('closed');

    await toggle.click();
    await expect(content).toBeVisible();
  });

  test('closes the open item of its group when another one opens', async ({ mount }) => {
    const component = await mount(
      <div>
        <Accordion summary="First" name="faq" open>
          First answer
        </Accordion>
        <Accordion summary="Second" name="faq">
          Second answer
        </Accordion>
        <Accordion summary="Third" name="other" open>
          Third answer
        </Accordion>
      </div>
    );
    await expect(component.getByText('First answer')).toBeVisible();
    await component.getByText('Second', { exact: true }).click();
    await expect(component.getByText('Second answer')).toBeVisible();
    await expect(component.getByText('First answer')).toBeHidden();
    await expect(component.getByText('Third answer')).toBeVisible();
  });

  test('keeps disclosures independently operable', async ({ mount }) => {
    const component = await mount(
      <div>
        <Accordion summary="First">First answer</Accordion>
        <Accordion summary="Second">Second answer</Accordion>
      </div>
    );
    const first = component.locator('details').nth(0);
    const second = component.locator('details').nth(1);

    await component.getByText('First', { exact: true }).click();
    await component.getByText('Second', { exact: true }).click();
    await expect(first).toHaveAttribute('open', '');
    await expect(second).toHaveAttribute('open', '');
  });

  test('turns the indicator over when open', async ({ mount }) => {
    const component = await mount(
      <div>
        <Accordion summary="Plus" data-testid="plus-minus">
          Answer
        </Accordion>
        <Accordion summary="Chevron" indicator="chevron" data-testid="chevron">
          Answer
        </Accordion>
      </div>
    );
    const read = async () => ({
      sign: await component
        .getByTestId('plus-minus')
        .locator('summary > [aria-hidden]')
        .evaluate((element) => getComputedStyle(element, '::before').content),
      verticalScale: await component
        .getByTestId('chevron')
        .locator('summary > [aria-hidden]')
        .evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).d),
    });
    expect(await read()).toEqual({ sign: '"+"', verticalScale: 1 });
    await component.getByText('Plus').click();
    await component.getByText('Chevron').click();
    await expect.poll(read).toEqual({ sign: '"−"', verticalScale: -1 });
  });

  for (const indicator of ['plus-minus', 'chevron'] as const) {
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`places the ${indicator} indicator at the inline end in ${dir}`, async ({ mount }) => {
        const component = await mount(
          <div dir={dir} style={{ width: '400px' }}>
            <Accordion summary="Question" indicator={indicator}>
              Answer
            </Accordion>
          </div>
        );
        const summary = (await component.locator('summary').boundingBox())!;
        const label = (await component.getByText('Question').boundingBox())!;
        const mark = (await component.locator('summary > [aria-hidden]').boundingBox())!;
        const summaryEnd = summary.x + summary.width;

        if (dir === 'ltr') {
          expect(summaryEnd - (mark.x + mark.width)).toBeCloseTo(4, 1);
          expect(label.x + label.width).toBeLessThan(mark.x);
        } else {
          expect(mark.x - summary.x).toBeCloseTo(4, 1);
          expect(mark.x + mark.width).toBeLessThan(label.x);
        }
      });
    }
  }

  test('shows the shared focus ring on a keyboard-focused summary', async ({ mount, page }) => {
    const component = await mount(
      <div
        style={
          {
            '--lufa-component-shared-focus-outline-width': '3px',
            '--lufa-component-shared-focus-outline-color': 'rgb(1, 2, 3)',
            '--lufa-component-shared-focus-outline-offset': '5px',
          } as CSSProperties
        }
      >
        <Accordion summary="Question">Answer</Accordion>
      </div>
    );
    const summary = component.locator('summary');
    await page.keyboard.press('Tab');
    await expect(summary).toBeFocused();
    await expect(summary).toHaveCSS('outline', 'rgb(1, 2, 3) solid 3px');
    await expect(summary).toHaveCSS('outline-offset', '5px');
  });

  test('passes axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <div>
        <Accordion summary="Collapsed item">Collapsed content</Accordion>
        <Accordion summary="Expanded item" open>
          Expanded content
        </Accordion>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`shows the indicator and the focus ring in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(<Accordion summary="Question">Answer</Accordion>);
      const summary = component.locator('summary');
      const indicator = summary.locator('[aria-hidden="true"]').first();

      expect(await paintedContrast(indicator, 'color', 'own')).toBeGreaterThanOrEqual(UI_CONTRAST);
      await page.keyboard.press('Tab');
      await expect(summary).toBeFocused();
      expect(await paintedContrast(summary, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all states', async ({ mount }) => {
    const component = await mount(
      <main>
        <h1>Frequently asked questions</h1>
        <Accordion summary="Collapsed item">Collapsed content</Accordion>
        <Accordion summary="Expanded item" open>
          Expanded content
        </Accordion>
      </main>
    );

    await expect(component).toHaveScreenshot('accordion-all-states.png');
  });
});
