/**
 * What Textarea, Select, Checkbox, Switch, Radio and RadioGroup have in common: where the props of
 * the consumer go, controlled values, native form participation, and the link with FormField.
 * Their own specs cover the rest.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Checkbox, FormField, Radio, RadioGroup, Select, Switch, Textarea } from '@grasdouble/lufa_design-system';

import type { ControlName } from './FormControls.harness';
import { ControlContractHarness, ControlledHarness, FormHarness } from './FormControls.harness';

type Locator = ReturnType<MountResult['locator']>;

const OPTIONS = [
  <option key="a" value="a">
    A
  </option>,
  <option key="b" value="b">
    B
  </option>,
];
const RADIOS = [<Radio key="a" value="a" label="A" />, <Radio key="b" value="b" label="B" />];

test.describe('Form control contract', () => {
  const change: Record<ControlName, (control: Locator) => Promise<unknown>> = {
    Textarea: (control) => control.fill('text'),
    Select: (control) => control.selectOption('b'),
    Checkbox: (control) => control.click(),
    Switch: (control) => control.click(),
    Radio: (control) => control.click(),
    RadioGroup: (control) => control.getByRole('radio').click(),
  };
  const subjects = [
    ['Textarea', 'TEXTAREA', 'textarea'],
    ['Select', 'SELECT', 'select-one'],
    ['Checkbox', 'INPUT', 'checkbox'],
    ['Switch', 'INPUT', 'checkbox'],
    ['Radio', 'INPUT', 'radio'],
    ['RadioGroup', 'FIELDSET', 'fieldset'],
  ] as const;

  for (const [name, tagName, type] of subjects) {
    test(`${name} gives layout props to its root, and the ref and other props to the native element`, async ({
      mount,
    }) => {
      const component = await mount(<ControlContractHarness name={name} />);
      const control = component.getByTestId('custom');
      await expect(control).toHaveJSProperty('tagName', tagName);
      await expect(control).toHaveJSProperty('type', type);
      await expect(control).toHaveAttribute('id', 'custom');
      await change[name](control);
      await expect(component.getByTestId('changed')).toHaveText('the ref element');

      const root = component.locator('.consumer');
      await expect(root).toHaveCount(1);
      await expect(root).toHaveAttribute('dir', 'rtl');
      await expect(root).toHaveCSS('opacity', '0.5');
      await expect(root).toHaveCSS('outline-offset', '3px');
      expect(await root.evaluate((element) => element.contains(document.getElementById('custom')))).toBe(true);
    });

    test(`${name} leaves nothing visible when hidden`, async ({ mount }) => {
      const component = await mount(<ControlContractHarness name={name} />);
      await expect(component.getByTestId('plain')).toBeVisible();
      await expect(component.getByTestId('hidden')).toBeHidden();
      const parts = component.getByTestId('hidden').locator('xpath=following-sibling::*');
      if (name !== 'Textarea' && name !== 'RadioGroup') {
        for (const part of await parts.all()) await expect(part).toBeHidden();
      }
    });
  }
});

test.describe('Controlled form controls', () => {
  const choice = (role: 'checkbox' | 'switch') => ({
    change: (component: Locator) => component.getByRole(role).click(),
    expectValue: (component: Locator, changed: boolean) =>
      expect(component.getByRole(role)).toBeChecked({ checked: changed }),
  });
  const subjects = {
    Textarea: {
      change: (component: Locator) => component.getByRole('textbox').pressSequentially('b'),
      expectValue: (component: Locator, changed: boolean) =>
        expect(component.getByRole('textbox')).toHaveValue(changed ? /^(ab|ba)$/ : 'a'),
    },
    Select: {
      change: (component: Locator) => component.getByRole('combobox').selectOption('b'),
      expectValue: (component: Locator, changed: boolean) =>
        expect(component.getByRole('combobox')).toHaveValue(changed ? 'b' : 'a'),
    },
    Checkbox: choice('checkbox'),
    Switch: choice('switch'),
    RadioGroup: {
      change: (component: Locator) => component.getByRole('radio', { name: 'B' }).click(),
      expectValue: async (component: Locator, changed: boolean) => {
        await expect(component.getByRole('radio', { name: 'A' })).toBeChecked({ checked: !changed });
        await expect(component.getByRole('radio', { name: 'B' })).toBeChecked({ checked: changed });
      },
    },
  };

  for (const [name, { change, expectValue }] of Object.entries(subjects)) {
    for (const locked of [false, true]) {
      test(`${name} ${locked ? 'keeps its value when the parent refuses' : 'takes'} the change, reported once`, async ({
        mount,
      }) => {
        const component = await mount(<ControlledHarness control={name as keyof typeof subjects} locked={locked} />);
        await change(component);
        await expect(component.getByTestId('calls')).toHaveText('1');
        await expectValue(component, !locked);
      });
    }
  }
});

test.describe('Native form participation', () => {
  const subjects = [
    {
      name: 'Textarea',
      required: <Textarea aria-label="Control" name="field" required />,
      initial: <Textarea aria-label="Control" name="field" defaultValue="first" />,
      change: (form: Locator) => form.getByRole('textbox').fill('text'),
      changed: 'field=text',
      reset: 'field=first',
    },
    {
      name: 'Select',
      required: (
        <Select aria-label="Control" name="field" placeholder="Choose" required>
          {OPTIONS}
        </Select>
      ),
      initial: (
        <Select aria-label="Control" name="field" placeholder="Choose" defaultValue="a">
          {OPTIONS}
        </Select>
      ),
      change: (form: Locator) => form.getByRole('combobox').selectOption('b'),
      changed: 'field=b',
      reset: 'field=a',
    },
    {
      name: 'Checkbox',
      required: <Checkbox label="Control" name="field" value="yes" required />,
      initial: <Checkbox label="Control" name="field" value="yes" defaultChecked />,
      change: (form: Locator) => form.getByRole('checkbox').click(),
      changed: 'field=yes',
      reset: 'field=yes',
    },
    {
      name: 'Switch',
      required: <Switch label="Control" name="field" required />,
      initial: <Switch label="Control" name="field" defaultChecked />,
      change: (form: Locator) => form.getByRole('switch').click(),
      changed: 'field=on',
      reset: 'field=on',
    },
    {
      name: 'RadioGroup',
      required: (
        <RadioGroup label="Control" name="field" required>
          {RADIOS}
        </RadioGroup>
      ),
      initial: (
        <RadioGroup label="Control" name="field" defaultValue="a">
          {RADIOS}
        </RadioGroup>
      ),
      change: (form: Locator) => form.getByRole('radio', { name: 'B' }).click(),
      changed: 'field=b',
      reset: 'field=a',
    },
  ];

  for (const { name, required, initial, change, changed, reset } of subjects) {
    test(`${name} blocks the form while required and empty, then submits its value`, async ({ mount }) => {
      const form = await mount(<FormHarness>{required}</FormHarness>);
      const submit = form.getByRole('button', { name: 'Submit' });
      await submit.click();
      await expect(form.getByTestId('data')).toHaveText('');
      await change(form);
      await submit.click();
      await expect(form.getByTestId('data')).toHaveText(changed);
      // Without a default value, a reset empties the control, so the form is blocked again.
      await form.getByRole('button', { name: 'Reset' }).click();
      await submit.click();
      await expect(form.getByTestId('data')).toHaveText('');
    });

    test(`${name} returns to its default value on reset, and submits nothing in a disabled fieldset`, async ({
      mount,
    }) => {
      const form = await mount(<FormHarness>{initial}</FormHarness>);
      const submit = form.getByRole('button', { name: 'Submit' });
      await change(form);
      await submit.click();
      await expect(form.getByTestId('data')).not.toHaveText(reset);
      await form.getByRole('button', { name: 'Reset' }).click();
      await submit.click();
      await expect(form.getByTestId('data')).toHaveText(reset);

      await form.update(
        <FormHarness>
          <fieldset disabled>{initial}</fieldset>
        </FormHarness>
      );
      await submit.click();
      await expect(form.getByTestId('data')).toHaveText('empty');
    });
  }
});

test.describe('Form controls in a FormField', () => {
  const own = { 'aria-describedby': 'extra', id: 'own' };
  const subjects = [
    { name: 'Textarea', role: 'textbox', control: <Textarea {...own} />, accessibleName: 'Field' },
    { name: 'Select', role: 'combobox', control: <Select {...own}>{OPTIONS}</Select>, accessibleName: 'Field' },
    // Both labels are visible, so both are in the name, each one once.
    { name: 'Checkbox', role: 'checkbox', control: <Checkbox label="Own" {...own} />, accessibleName: 'Field Own' },
    { name: 'Switch', role: 'switch', control: <Switch label="Own" {...own} />, accessibleName: 'Field Own' },
  ] as const;

  for (const { name, role, control, accessibleName } of subjects) {
    test(`${name} takes the label, description, error and required state of its field`, async ({ mount }) => {
      const component = await mount(
        <div>
          <FormField label="Field" description="Help." errorMessage="Error." required>
            {control}
          </FormField>
          <p id="extra">Extra.</p>
        </div>
      );
      const subject = component.getByRole(role);
      await expect(subject).toHaveAttribute('id', 'own');
      await expect(subject).toHaveAccessibleName(accessibleName);
      await expect(subject).toHaveAccessibleDescription('Help. Error. Extra.');
      await expect(subject).toHaveAttribute('aria-invalid', 'true');
      await expect(subject).toHaveAttribute('required');
      await component.getByText('Field', { exact: false }).first().click();
      await expect(subject).toBeFocused();
    });
  }
});
