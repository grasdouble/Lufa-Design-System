import React, { useState } from 'react';

import { Checkbox } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return <Checkbox label="Remember me" />;
}

export function ErrorDemo() {
  return (
    <Checkbox label="I accept the terms" name="terms" required errorMessage="You must accept the terms to continue." />
  );
}

export function SelectAllDemo() {
  const [items, setItems] = useState([true, false]);
  const labels = ['Email', 'SMS'];
  const all = items.every(Boolean);
  const some = items.some(Boolean);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <Checkbox
        label="Select all"
        checked={all}
        indeterminate={some && !all}
        onChange={(event) => setItems(items.map(() => event.target.checked))}
      />
      {labels.map((label, index) => (
        <Checkbox
          key={label}
          label={label}
          checked={items[index]}
          onChange={(event) => setItems(items.map((value, i) => (i === index ? event.target.checked : value)))}
        />
      ))}
    </div>
  );
}
