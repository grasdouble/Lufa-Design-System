/**
 * What the form controls have in common: where the props of the consumer go, controlled values,
 * native form participation, the link with FormField, and the states of the three text-like fields
 * (Input, Textarea and Select), which share one stylesheet config. Their own specs cover the rest.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import {
  Checkbox,
  FormField,
  Input,
  Radio,
  RadioGroup,
  Select,
  Switch,
  Textarea,
} from '@grasdouble/lufa_design-system';

import type { StyleCase } from '../support/styles';
import type { ControlName } from './FormControls.harness';
import { SIZES } from '../support/choice';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, expectStyles, token } from '../support/styles';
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
    Input: (control) => control.fill('text'),
    Textarea: (control) => control.fill('text'),
    Select: (control) => control.selectOption('b'),
    Checkbox: (control) => control.click(),
    Switch: (control) => control.click(),
    Radio: (control) => control.click(),
    RadioGroup: (control) => control.getByRole('radio').click(),
  };
  const subjects = [
    ['Input', 'INPUT', 'text'],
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
      if (!['Input', 'Textarea', 'RadioGroup'].includes(name)) {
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

type FieldState = { error?: boolean; disabled?: boolean; readOnly?: boolean };
type FieldProps = FieldState & { size?: 'sm' | 'md' | 'lg'; 'aria-label'?: string; 'data-testid'?: string };

test.describe('Text-like field states', () => {
  const border = (color: string, line = 'solid') =>
    `${token('component-input-border-width')} ${line} ${token(`component-input-border-${color}`)}`;

  const DEFAULT = {
    'background-color': token('component-input-background-default'),
    color: token('component-input-text-default'),
    border: border('default'),
    'border-radius': token('component-input-border-radius'),
    'outline-style': 'none',
  };
  /** The second line inside the border is the cue that is not a color. */
  const ERROR = {
    'background-color': token('component-input-background-error'),
    color: token('component-input-text-default'),
    border: border('error'),
    outline: border('error'),
    'outline-offset': '-2px',
  };
  const DISABLED = {
    'background-color': token('component-input-background-disabled'),
    color: token('semantic-ui-text-tertiary'),
    border: border('disabled'),
    cursor: token('component-input-state-disabled-cursor'),
    'outline-style': 'none',
    // Browsers fade a disabled select, which would undo the contrast of its text.
    opacity: '1',
  };
  /** Each state, and the border it has under the pointer. */
  const STATES: (StyleCase & { props: FieldState; hover: string })[] = [
    { id: 'default', props: {}, styles: DEFAULT, hover: border('hover') },
    { id: 'error', props: { error: true }, styles: ERROR, hover: border('error') },
    {
      id: 'read-only',
      props: { readOnly: true },
      styles: { ...DEFAULT, border: border('default', 'dashed') },
      // Its text can still be selected, so the field still reacts.
      hover: border('hover', 'dashed'),
    },
    {
      id: 'read-only with an error',
      props: { readOnly: true, error: true },
      styles: { ...ERROR, border: border('error', 'dashed') },
      hover: border('error', 'dashed'),
    },
    ...[{}, { error: true }, { readOnly: true }, { readOnly: true, error: true }].map((props) => ({
      id: `disabled ${Object.keys(props).join(' ')}`.trim(),
      props: { ...props, disabled: true },
      styles: DISABLED,
      hover: border('disabled'),
    })),
  ];
  const ENABLED = STATES.filter(({ props }) => !props.disabled);

  const fields = [
    {
      name: 'Input',
      states: STATES,
      render: (props: FieldProps) => <Input key={props['data-testid']} defaultValue="Text" {...props} />,
    },
    {
      name: 'Textarea',
      states: STATES,
      render: (props: FieldProps) => <Textarea key={props['data-testid']} defaultValue="Text" {...props} />,
    },
    {
      // HTML has no read-only select.
      name: 'Select',
      states: STATES.filter(({ props }) => !props.readOnly),
      render: ({ readOnly: _, ...props }: FieldProps) => (
        <Select key={props['data-testid']} {...props}>
          {OPTIONS}
        </Select>
      ),
    },
  ];

  for (const { name, states, render } of fields) {
    const all = (props: FieldProps = {}) =>
      states.map((state) => render({ ...props, ...state.props, 'aria-label': state.id, 'data-testid': state.id }));
    const enabled = states.filter((state) => ENABLED.includes(state));

    test(`${name} has the styles of every state, and disabled ones over the others`, async ({ mount }) => {
      await expectStyles(await mount(<div>{all()}</div>), states);
    });

    test(`${name} looks disabled inside a disabled fieldset`, async ({ mount }) => {
      const component = await mount(
        <fieldset disabled>
          {enabled.map(({ id, props }) => render({ ...props, 'aria-label': id, 'data-testid': id }))}
        </fieldset>
      );
      await expect(component.getByTestId('default')).toBeDisabled();
      await expectStyles(
        component,
        enabled.map(({ id }) => ({ id, styles: DISABLED }))
      );
    });

    test(`${name} changes its border on hover, unless invalid or disabled`, async ({ mount }) => {
      const component = await mount(<div>{all()}</div>);
      for (const { id, hover } of states) {
        await component.getByTestId(id).hover({ force: true });
        await test.step(id, () => expectStyle(component.getByTestId(id), { border: hover }));
      }
    });

    test(`${name} shows its focus over the hover, read-only and error states`, async ({ mount, page }) => {
      const component = await mount(<div>{all()}</div>);
      for (const { id, props } of enabled) {
        const field = component.getByTestId(id);
        await page.keyboard.press('Tab');
        await expect(field).toBeFocused();
        await field.hover();
        const color = props.error ? 'component-input-focus-error-border' : 'component-input-border-focus';
        await test.step(id, () =>
          expectStyle(field, {
            border: `${token('component-input-border-width')} ${props.readOnly ? 'dashed' : 'solid'} ${token(color)}`,
            outline: token('component-input-focus-outline'),
            'box-shadow': token(`component-input-focus-${props.error ? 'error-shadow' : 'shadow'}`),
          })
        );
      }
    });

    for (const size of SIZES) {
      test(`${name} has the ${size} size tokens, and the same box in every state`, async ({ mount }) => {
        const component = await mount(<div>{all({ size })}</div>);
        await expectStyle(component.getByTestId('default'), {
          'min-height': token(`component-input-height-${size}`),
          'padding-block': token(`component-input-padding-${size}-block`),
          'padding-left': token(`component-input-padding-${size}-inline`),
          'font-size': token(`component-input-font-size-${size}`),
        });
        const boxes = await Promise.all(
          states.map(({ id }) =>
            component.getByTestId(id).evaluate((element) => {
              const { width, height } = element.getBoundingClientRect();
              const { padding } = getComputedStyle(element);
              return { width, height, padding, top: element.clientTop, left: element.clientLeft };
            })
          )
        );
        for (const [index, { id }] of states.entries()) expect.soft(boxes[index], id).toEqual(boxes[0]);
      });
    }

    test(`${name} animates its border unless reduced motion is requested`, async ({ mount, page }) => {
      const component = await mount(<div>{render({ 'aria-label': 'Field', 'data-testid': 'field' })}</div>);
      await expect(component.getByTestId('field')).toHaveCSS('transition-property', 'border-color, box-shadow');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expectStyle(component.getByTestId('field'), { transition: 'none' });
    });

    test(`${name} tells its states and its focus apart in forced colors`, async ({ mount, page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const component = await mount(<div>{all()}</div>);
      const readLines = (id: string) =>
        component.getByTestId(id).evaluate((element) => {
          const { borderTopStyle, outlineStyle, outlineWidth, outlineOffset, outlineColor, backgroundColor } =
            getComputedStyle(element);
          const outline = outlineStyle === 'none' ? 'none' : `${outlineStyle} ${outlineWidth} ${outlineOffset}`;
          return {
            line: borderTopStyle,
            outline,
            visible: !/^rgba\(.*, 0\)$/.test(outlineColor) && outlineColor !== backgroundColor,
          };
        });
      for (const { id, props } of states) {
        const { line, outline } = await readLines(id);
        expect.soft({ line, outline }, id).toEqual({
          line: props.readOnly && !props.disabled ? 'dashed' : 'solid',
          outline: props.error && !props.disabled ? 'solid 1px -2px' : 'none',
        });
      }
      // The ring is outside the border and twice as thick, so an invalid field still shows its focus.
      for (const { id } of enabled) {
        await page.keyboard.press('Tab');
        await expect(component.getByTestId(id)).toBeFocused();
        expect.soft(await readLines(id), `${id}, focused`).toMatchObject({ outline: 'solid 2px 0px', visible: true });
      }
    });

    test(`${name} passes axe in every mode`, async ({ mount, page }) => {
      await mount(
        <div>
          <FormField label="Default" description="Help.">
            {render({})}
          </FormField>
          {enabled.map(({ id, props: { error, ...props } }) => (
            <FormField key={id} label={id} errorMessage={error && 'Fix this field.'} required>
              {render(props)}
            </FormField>
          ))}
        </div>
      );
      await expectAccessibleInEveryMode(page);
    });

    for (const mode of THEME_MODES) {
      test(`${name} shows its borders, focus ring and disabled text in ${mode} mode`, async ({ mount, page }) => {
        await setThemeMode(page, mode);
        const component = await mount(<div>{all()}</div>);
        const disabled = await paintedContrast(component.getByTestId('disabled'), 'color', 'own');
        expect.soft(disabled, 'disabled text').toBeGreaterThanOrEqual(textContrast(mode));

        for (const { id, hover } of enabled) {
          const field = component.getByTestId(id);
          const expectBorder = async (state: string) => {
            for (const backdrop of ['own', 'surrounding'] as const) {
              const contrast = await paintedContrast(field, 'border-top-color', backdrop);
              expect.soft(contrast, `${id} ${state}, ${backdrop} backdrop`).toBeGreaterThanOrEqual(UI_CONTRAST);
            }
          };
          await expectBorder('at rest');
          await field.hover();
          await expectStyle(field, { border: hover });
          await expectBorder('hovered');
          await page.keyboard.press('Tab');
          await expect(field).toBeFocused();
          const ring = await paintedContrast(field, 'box-shadow', 'surrounding');
          expect.soft(ring, `${id} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
      });
    }
  }
});
