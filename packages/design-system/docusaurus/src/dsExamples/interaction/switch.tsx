import React, { useState } from 'react';

import { Switch } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  const [on, setOn] = useState(false);

  return (
    <Switch
      label="Email alerts"
      description={on ? 'You get one email a day.' : 'You get no email alerts.'}
      checked={on}
      onChange={(event) => setOn(event.target.checked)}
    />
  );
}

export function DisabledDemo() {
  return <Switch label="Locked by your administrator" disabled />;
}
