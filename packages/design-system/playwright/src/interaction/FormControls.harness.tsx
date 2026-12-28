/**
 * Test harness components shared by the form control specs.
 * Defined here (not in the spec files) so Playwright CT can bundle them.
 */

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { useRef, useState } from 'react';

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

export type ControlName = 'Input' | 'Textarea' | 'Select' | 'Checkbox' | 'Switch' | 'Radio' | 'RadioGroup';

type ContractProps = Pick<ComponentPropsWithoutRef<'div'>, 'id' | 'className' | 'style' | 'dir' | 'hidden'> & {
  'data-testid': string;
};

/** Renders a control as is, hidden, and with everything a consumer can pass to it. */
export function ControlContractHarness({ name }: { name: ControlName }) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const select = useRef<HTMLSelectElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const [changed, setChanged] = useState('nothing');
  const report = (current: Element | null) => (event: { currentTarget: Element }) =>
    setChanged(event.currentTarget === current ? 'the ref element' : 'another element');

  const render = (props: ContractProps, observed = false) => {
    switch (name) {
      case 'Input':
        return (
          <Input
            aria-label="Control"
            {...props}
            {...(observed && { ref: input, onChange: (event) => report(input.current)(event) })}
          />
        );
      case 'Textarea':
        return (
          <Textarea
            aria-label="Control"
            {...props}
            {...(observed && { ref: textarea, onChange: (event) => report(textarea.current)(event) })}
          />
        );
      case 'Select':
        return (
          <Select
            aria-label="Control"
            {...props}
            {...(observed && { ref: select, onChange: (event) => report(select.current)(event) })}
          >
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
        );
      case 'Checkbox':
        return (
          <Checkbox
            label="Control"
            {...props}
            {...(observed && { ref: input, onChange: (event) => report(input.current)(event) })}
          />
        );
      case 'Switch':
        return (
          <Switch
            label="Control"
            {...props}
            {...(observed && { ref: input, onChange: (event) => report(input.current)(event) })}
          />
        );
      case 'Radio':
        return (
          <RadioGroup label="Group">
            <Radio
              value="a"
              label="Control"
              {...props}
              {...(observed && { ref: input, onChange: (event) => report(input.current)(event) })}
            />
          </RadioGroup>
        );
      case 'RadioGroup':
        return (
          <RadioGroup
            label="Control"
            {...props}
            {...(observed && { ref: fieldset, onChange: (event) => report(fieldset.current)(event) })}
          >
            <Radio value="a" label="A" />
          </RadioGroup>
        );
    }
  };

  return (
    <div>
      <style>{'.consumer { opacity: 0.5; }'}</style>
      {render({ 'data-testid': 'plain' })}
      {render({ 'data-testid': 'hidden', hidden: true })}
      {render(
        {
          'data-testid': 'custom',
          id: 'custom',
          className: 'consumer',
          style: { outlineOffset: '3px' },
          dir: 'rtl',
        },
        true
      )}
      <output data-testid="changed">{changed}</output>
    </div>
  );
}

/** Native form that shows the data it submits. Validation stays native. */
export function FormHarness({ children }: { children: ReactNode }) {
  const [data, setData] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const entries = Array.from(
          new FormData(event.currentTarget),
          ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`
        );
        setData(entries.join('&') || 'empty');
      }}
      onReset={() => setData('')}
    >
      {children}
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
      <output data-testid="data">{data}</output>
    </form>
  );
}

/** One controlled control. When `locked`, the parent refuses every change. */
export function ControlledHarness({
  control,
  locked = false,
}: {
  control: Exclude<ControlName, 'Input' | 'Radio'>;
  locked?: boolean;
}) {
  const [text, setText] = useState('a');
  const [checked, setChecked] = useState(false);
  const [calls, setCalls] = useState(0);
  const changeText = (next: string) => {
    setCalls((count) => count + 1);
    if (!locked) setText(next);
  };
  const changeChecked = (next: boolean) => {
    setCalls((count) => count + 1);
    if (!locked) setChecked(next);
  };
  return (
    <div>
      {control === 'Textarea' && (
        <Textarea aria-label="Control" value={text} onChange={(event) => changeText(event.target.value)} />
      )}
      {control === 'Select' && (
        <Select aria-label="Control" value={text} onChange={(event) => changeText(event.target.value)}>
          <option value="a">A</option>
          <option value="b">B</option>
        </Select>
      )}
      {control === 'Checkbox' && (
        <Checkbox label="Control" checked={checked} onChange={(event) => changeChecked(event.target.checked)} />
      )}
      {control === 'Switch' && (
        <Switch label="Control" checked={checked} onChange={(event) => changeChecked(event.target.checked)} />
      )}
      {control === 'RadioGroup' && (
        <RadioGroup label="Control" value={text} onValueChange={changeText}>
          <Radio value="a" label="A" />
          <Radio value="b" label="B" />
        </RadioGroup>
      )}
      <output data-testid="calls">{calls}</output>
    </div>
  );
}

/**
 * Mixed checkbox. `parent` is what the parent does after a click:
 * `resolve` clears the mixed state, `render` renders again with the same props, `ignore` does nothing.
 */
export function MixedCheckboxHarness({ parent }: { parent: 'resolve' | 'render' | 'ignore' }) {
  const [mixed, setMixed] = useState(true);
  const [checked, setChecked] = useState(false);
  const [renders, setRenders] = useState(0);
  return (
    <div>
      <Checkbox
        label="Select all"
        checked={checked}
        indeterminate={mixed}
        onChange={(event) => {
          if (parent === 'resolve') {
            setMixed(false);
            setChecked(event.target.checked);
          }
          if (parent === 'render') setRenders((count) => count + 1);
        }}
      />
      <output data-testid="renders">{renders}</output>
    </div>
  );
}

/** A radio group misplaced in a FormField: the field must not give its id to every radio. */
export function RadioGroupInFieldHarness() {
  return (
    <FormField label="Field" description="Field help." errorMessage="Field error." required>
      <RadioGroup label="Delivery">
        <Radio value="standard" label="Standard" />
        <Radio value="express" label="Express" />
      </RadioGroup>
    </FormField>
  );
}
