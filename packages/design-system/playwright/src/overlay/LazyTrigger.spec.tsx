import { expect, test } from '@playwright/experimental-ct-react';

import { failOnReactErrors } from '../support/overlay';
import { LazyTrigger } from './LazyTrigger.harness';

test.describe('Trigger from a server component', () => {
  failOnReactErrors();

  for (const overlay of ['Modal', 'Popover', 'DropdownMenu', 'Tooltip'] as const) {
    test(`should open the ${overlay}`, async ({ mount, page }) => {
      const component = await mount(<LazyTrigger overlay={overlay} />);
      const trigger = component.getByRole('button', { name: 'Open' });

      if (overlay === 'Tooltip') await trigger.hover();
      else await trigger.click();

      await expect(page.getByText('Text', { exact: true })).toBeVisible();
    });
  }
});
