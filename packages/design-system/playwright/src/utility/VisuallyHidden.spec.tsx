/**
 * VisuallyHidden Component - Playwright Component Tests
 *
 * The element contract (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { VisuallyHidden } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';

test.describe('VisuallyHidden', () => {
  test('should name a control without painting anything or changing the layout', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '200px' }}>
        <button data-testid="reference">Delete</button>
        <button data-testid="labelled">
          Delete<VisuallyHidden> {'the selected document '.repeat(20)}</VisuallyHidden>
        </button>
      </div>
    );
    const reference = (await component.getByTestId('reference').boundingBox())!;
    const labelled = component.getByTestId('labelled');

    await expect(labelled).toHaveAccessibleName(/^Delete the selected document the selected document/);
    expect(await labelled.boundingBox()).toMatchObject({ width: reference.width, height: reference.height });

    const hidden = labelled.locator('span');
    expect(await hidden.boundingBox()).toMatchObject({ width: 1, height: 1 });
    await expect(hidden).toHaveCSS('position', 'absolute');
    await expect(hidden).toHaveCSS('overflow', 'hidden');
    await expect(hidden).toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <button>
        <VisuallyHidden>Label</VisuallyHidden>
      </button>
    );
    await expectAccessibleInEveryMode(page);
  });
});
