import React, { useRef, useState } from 'react';

import { Button, Radio, RadioGroup } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <RadioGroup label="Delivery" name="delivery" defaultValue="standard">
      <Radio value="standard" label="Standard" description="3 to 5 days" />
      <Radio value="express" label="Express" />
    </RadioGroup>
  );
}

export function ControlledDemo() {
  const [plan, setPlan] = useState('free');

  return (
    <RadioGroup label="Plan" value={plan} onValueChange={setPlan}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
    </RadioGroup>
  );
}

export function SubmitDemo() {
  const firstRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!data.get('plan')) {
          setError('Choose a plan to continue.');
          firstRef.current?.focus();
          return;
        }
        setError(undefined);
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      <RadioGroup label="Plan" name="plan" description="You can change your plan later." errorMessage={error} required>
        <Radio ref={firstRef} value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>
      <Button type="submit">Continue</Button>
    </form>
  );
}
