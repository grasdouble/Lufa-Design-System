/**
 * Test harness components for the Tabs spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import type { TabsProps } from '@grasdouble/lufa_design-system';
import { Tab, TabList, TabPanel, Tabs } from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';
import { VALUES } from './Tabs.values';

const PAGE: CSSProperties = { padding: '16px', backgroundColor: 'var(--lufa-semantic-ui-background-page)' };
const NAMES = ['Profile', 'Billing', 'Team', 'Security'];

/** Four tabs between two buttons. The third one is disabled, and the second panel holds a field. */
export function TabsHarness({
  strict = false,
  initial = 'Profile',
  activation,
  dir,
  disabled = ['Team'],
}: {
  strict?: boolean;
  initial?: string;
  disabled?: string[];
} & Pick<TabsProps, 'activation' | 'dir'>) {
  const log = useLog();
  return (
    <div style={PAGE}>
      <button type="button">Before</button>
      <MaybeStrict enabled={strict}>
        <Tabs defaultValue={initial} activation={activation} dir={dir} onValueChange={log.write}>
          <TabList aria-label="Account">
            {NAMES.map((name) => (
              <Tab
                key={name}
                value={name}
                disabled={disabled.includes(name)}
                onClick={() => log.write(`click-${name}`)}
              >
                {name}
              </Tab>
            ))}
          </TabList>
          {NAMES.map((name) => (
            <TabPanel key={name} value={name}>
              {name === 'Billing' ? <input aria-label="Card" /> : `${name} content`}
            </TabPanel>
          ))}
        </Tabs>
      </MaybeStrict>
      <button type="button">After</button>
      {log.output}
    </div>
  );
}

/** The parent holds the value, and can refuse a new one. */
export function ControlledHarness({ refuses = false }: { refuses?: boolean }) {
  const log = useLog();
  const [value, setValue] = useState('A');
  return (
    <div>
      <Tabs
        value={value}
        onValueChange={(next) => {
          log.write(next);
          if (!refuses) setValue(next);
        }}
      >
        <TabList aria-label="Letters">
          <Tab value="A">A</Tab>
          <Tab value="B">B</Tab>
        </TabList>
        <TabPanel value="A">First</TabPanel>
        <TabPanel value="B">Second</TabPanel>
      </Tabs>
      <button type="button" onClick={() => setValue('B')}>
        Set B
      </button>
      {log.output}
    </div>
  );
}

/** Tabs in a state of its own: the list that holds them does not render when it changes. */
function LateTabs() {
  const [names, setNames] = useState(['Late 1']);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const act = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (action === 'add') setNames((current) => [...current, `Late ${current.length + 1}`]);
      if (action === 'remove') setNames([]);
      if (action === 'hide') setHidden((current) => !current);
    };
    window.addEventListener('late-tabs', act);
    return () => window.removeEventListener('late-tabs', act);
  }, []);
  return names.map((name) => (
    <Tab key={name} value={name} hidden={hidden}>
      {name}
    </Tab>
  ));
}

const Wrapped = ({ name }: { name: string }) => (
  <div role="presentation">
    <Tab value={name}>{name}</Tab>
  </div>
);

/** Tabs in a fragment, in a wrapper component, and in a component with a state of its own. */
export const DynamicHarness = ({ initial, strict = false }: { initial: string; strict?: boolean }) => (
  <MaybeStrict enabled={strict}>
    <Tabs defaultValue={initial}>
      <TabList aria-label="Dynamic">
        <LateTabs />
        <>
          <Tab value="Fragment">Fragment</Tab>
        </>
        <Wrapped name="Wrapped" />
      </TabList>
      {['Late 1', 'Late 2', 'Fragment', 'Wrapped'].map((name) => (
        <TabPanel key={name} value={name}>
          {name} content
        </TabPanel>
      ))}
    </Tabs>
  </MaybeStrict>
);

/** Tabs in the panels of others, with the same values. The second outer panel is hidden at first. */
export function NestedHarness({ strict = false }: { strict?: boolean }) {
  const log = useLog();
  const inner = (name: string) => (
    <Tabs defaultValue="one" onValueChange={(value) => log.write(`${name}:${value}`)}>
      <TabList aria-label={name}>
        <Tab value="one">{name} one</Tab>
        <Tab value="two">{name} two</Tab>
      </TabList>
      <TabPanel value="one">{name} first</TabPanel>
      <TabPanel value="two">{name} second</TabPanel>
    </Tabs>
  );
  return (
    <div>
      <MaybeStrict enabled={strict}>
        <Tabs defaultValue="one" onValueChange={(value) => log.write(`outer:${value}`)}>
          <TabList aria-label="outer">
            <Tab value="one">outer one</Tab>
            <Tab value="two">outer two</Tab>
          </TabList>
          <TabPanel value="one">{inner('shown')}</TabPanel>
          <TabPanel value="two">{inner('late')}</TabPanel>
        </Tabs>
      </MaybeStrict>
      {log.output}
    </div>
  );
}

export const ValuesHarness = () => (
  <div>
    {['first', 'second'].map((group) => (
      <Tabs key={group} defaultValue={VALUES[0]}>
        <TabList aria-label={group}>
          {VALUES.map((value, index) => (
            <Tab key={value} value={value}>
              {group} {index}
            </Tab>
          ))}
        </TabList>
        {VALUES.map((value, index) => (
          <TabPanel key={value} value={value}>
            {group} panel {index}
          </TabPanel>
        ))}
      </Tabs>
    ))}
  </div>
);

/** A list whose value matches no tab, in a panel that is hidden at first. */
export const HiddenListHarness = () => (
  <Tabs defaultValue="one">
    <TabList aria-label="outer">
      <Tab value="one">One</Tab>
      <Tab value="two">Two</Tab>
    </TabList>
    <TabPanel value="two">
      <Tabs defaultValue="unknown">
        <TabList aria-label="inner">
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
        </TabList>
      </Tabs>
    </TabPanel>
  </Tabs>
);

/** Panels with a display of the consumer, in a class and inline. */
export const DisplayHarness = () => (
  <div>
    <style>{'.consumer { display: grid; } #strong .consumer { display: flex; }'}</style>
    <div id="strong">
      <Tabs defaultValue="shown">
        <TabList aria-label="Displays">
          {['shown', 'class', 'inline'].map((value) => (
            <Tab key={value} value={value}>
              {value}
            </Tab>
          ))}
        </TabList>
        <TabPanel value="shown" className="consumer" data-testid="shown">
          Shown
        </TabPanel>
        <TabPanel value="class" className="consumer" data-testid="class">
          <button type="button">In a class</button>
        </TabPanel>
        <TabPanel value="inline" style={{ display: 'flex' }} data-testid="inline">
          <button type="button">Inline</button>
        </TabPanel>
      </Tabs>
    </div>
  </div>
);

/** A panel that starts with a control, and is not a tab stop itself. */
export const OptOutHarness = () => (
  <Tabs defaultValue="form">
    <TabList aria-label="Opt out">
      <Tab value="form">Form</Tab>
    </TabList>
    <TabPanel value="form" tabIndex={-1}>
      <input aria-label="Name" />
    </TabPanel>
  </Tabs>
);

const LONG = ['Overview', 'Notifications', 'Integrations', 'Permissions', 'Unbreakable'.repeat(5)];

export const WrappingHarness = ({ dir }: Pick<TabsProps, 'dir'>) => (
  <Tabs defaultValue="Overview" dir={dir}>
    <TabList aria-label="Settings">
      {LONG.map((name) => (
        <Tab key={name} value={name}>
          {name}
        </Tab>
      ))}
    </TabList>
  </Tabs>
);

/** Reports the elements of the refs. */
export function TabsPropsHarness() {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [refs, setRefs] = useState('');
  return (
    <div>
      <Tabs ref={root} defaultValue="a" id="tabs" className="consumer">
        <TabList ref={list} aria-labelledby="title" className="consumer">
          <Tab ref={tab} value="a" className="consumer" aria-describedby="title">
            A
          </Tab>
        </TabList>
        <TabPanel ref={panel} value="a" className="consumer">
          Content
        </TabPanel>
      </Tabs>
      <h2 id="title">Title</h2>
      <button
        type="button"
        onClick={() =>
          setRefs([root, list, tab, panel].map(({ current }) => current?.getAttribute('role') ?? current?.id).join(' '))
        }
      >
        Read refs
      </button>
      <output data-testid="refs">{refs}</output>
    </div>
  );
}

export const LoneTabHarness = () => <Tab value="a">Alone</Tab>;

export const TabsHydrationHarness = ({ serverHtml }: { serverHtml: string }) => (
  <Hydration serverHtml={serverHtml}>
    <Tabs defaultValue="b">
      <TabList aria-label="Letters">
        <Tab value="a">A</Tab>
        <Tab value="b">B</Tab>
      </TabList>
      <TabPanel value="a">First</TabPanel>
      <TabPanel value="b">Second</TabPanel>
    </Tabs>
  </Hydration>
);

const variant = (label: string, props: Pick<TabsProps, 'size' | 'dir'>, content: ReactNode) => (
  <Tabs key={label} defaultValue="Billing" {...props}>
    <TabList aria-label={label}>
      {NAMES.map((name) => (
        <Tab key={name} value={name} disabled={name === 'Team'}>
          {name}
        </Tab>
      ))}
    </TabList>
    <TabPanel value="Billing">{content}</TabPanel>
  </Tabs>
);

/** Every variant, for the screenshot. */
export const TabsVariantsHarness = () => (
  <div style={{ ...PAGE, display: 'grid', gap: '16px', width: '480px' }}>
    {(['sm', 'md', 'lg'] as const).map((size) => variant(`Size ${size}`, { size }, `Size ${size}`))}
    {variant('Right to left', { dir: 'rtl' }, 'Right to left')}
    <div style={{ width: '220px' }}>{variant('Narrow', {}, 'Narrow')}</div>
  </div>
);
