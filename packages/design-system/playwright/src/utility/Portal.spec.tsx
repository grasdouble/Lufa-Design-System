import { execFileSync } from 'node:child_process';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/experimental-ct-react';

import { Portal } from '@grasdouble/lufa_design-system';

import { PortalContainerHarness, PortalHydrationHarness } from './Portal.harness';

/** Renders the tree hydrated by PortalHydrationHarness in a real Node process, without any DOM. */
const SERVER_RENDER = `
  import { createElement as h } from 'react';
  import { renderToString } from 'react-dom/server';
  import { Portal } from '@grasdouble/lufa_design-system';
  process.stdout.write(renderToString(
    h('div', null, h('p', null, 'Before'), h(Portal, null, h('div', { 'data-testid': 'overlay' }, 'Overlay')), h('span', null, 'After'))
  ));
`;

test.describe('Portal', () => {
  // Test interaction with Portal is tricky in component testing because it renders outside root.
  // We mostly verify it doesn't crash and renders content.

  test('should render content in portal', async ({ mount, page }) => {
    await mount(
      <Portal>
        <div data-testid="portal-content">Portal Content</div>
      </Portal>
    );

    // Locate element on page (it attaches to body)
    const content = page.getByTestId('portal-content');
    await expect(content).toBeVisible();
    await expect(content).toHaveText('Portal Content');
  });

  test('should hydrate server markup without a recoverable error', async ({ mount, page }) => {
    const serverHtml = execFileSync(process.execPath, ['--input-type=module', '--eval', SERVER_RENDER], {
      encoding: 'utf8',
    });
    expect(serverHtml).toBe('<div><p>Before</p><span>After</span></div>');

    const component = await mount(<PortalHydrationHarness serverHtml={serverHtml} />);

    await expect(page.getByTestId('overlay')).toBeVisible();
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
    await expect(component.getByTestId('server-node-reused')).toHaveText('yes');
  });

  test('should render into a custom container and leave it empty on unmount', async ({ mount, page }) => {
    const component = await mount(<PortalContainerHarness />);
    const container = component.getByTestId('container');

    await expect(container.getByTestId('overlay')).toBeVisible();
    await component.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByTestId('overlay')).toHaveCount(0);
    await expect(container).toBeEmpty();
  });

  test('should pass a11y checks', async ({ mount, page }) => {
    await mount(
      <Portal>
        <div role="status">Accessible Status Message</div>
      </Portal>
    );
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['page-has-heading-one', 'landmark-one-main', 'region'])
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
