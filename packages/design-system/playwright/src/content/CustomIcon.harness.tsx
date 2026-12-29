/**
 * Test harness components for the CustomIcon spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ReactElement } from 'react';
import { lazy, Suspense } from 'react';

import type { IconProps, IconSource } from '@grasdouble/lufa_design-system';
import { Button, DropdownMenu, DropdownMenuItem, Icon, IconButton } from '@grasdouble/lufa_design-system';

/** Twice as wide as high, so that a stretched drawing shows. The path fills the whole viewBox. */
const Drawing = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 12" fill="none" stroke="currentColor" {...props}>
    <path data-part="drawing" d="M0 0h24v12H0z" strokeWidth={0} fill="currentColor" />
  </svg>
);

/** An element as React gives it to a client component when a server component wrote it. */
const lazyElement = (element: ReactElement) =>
  lazy(() => Promise.resolve({ default: element as never })) as unknown as ReactElement;

/** What consumers bring: every one of them must look and be exposed like a named icon. */
const CUSTOM = {
  plain: <Drawing />,
  'own size': <Drawing width={48} height={48} />,
  'small size': <Drawing width="8" height="8" />,
  'inline size': <Drawing style={{ width: '4em', height: '4em' }} />,
  'own name': (
    <Drawing role="img" aria-label="Own name" tabIndex={undefined}>
      <title>Own title</title>
    </Drawing>
  ),
  component: <Drawing className="icon-library" />,
  lazy: lazyElement(<Drawing width={48} height={48} />),
} satisfies Record<string, ReactElement>;

export type CustomIconKind = keyof typeof CUSTOM;

const sourceOf = (kind: CustomIconKind | 'named'): IconSource => (kind === 'named' ? 'star' : CUSTOM[kind]);

type HarnessProps = { kind: CustomIconKind | 'named' };
type IconLook = Pick<IconProps, 'size' | 'color' | 'title'>;

const AnyIcon = ({ kind, id = 'icon', ...props }: HarnessProps & IconLook & { id?: string }) =>
  kind === 'named' ? (
    <Icon data-testid={id} name="star" {...props} />
  ) : (
    <Icon data-testid={id} {...props}>
      {CUSTOM[kind]}
    </Icon>
  );

export const IconHarness = (props: HarnessProps & IconLook) => (
  <main style={{ fontSize: '40px' }}>
    <Suspense>
      <AnyIcon {...props} />
    </Suspense>
  </main>
);

/** A named icon and a custom one, in every size. */
export const IconSizesHarness = ({ kind }: HarnessProps) => (
  <main style={{ fontSize: '40px' }}>
    <Suspense>
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
        <div key={size}>
          <AnyIcon id={`named ${size}`} kind="named" size={size} />
          <AnyIcon id={`custom ${size}`} kind={kind} size={size} />
        </div>
      ))}
    </Suspense>
  </main>
);

/** An SVG with its own colours. */
export const PaintedIconHarness = () => (
  <main>
    <Icon color="success">
      <svg viewBox="0 0 24 24" fill="rgb(1, 2, 3)" stroke="rgb(4, 5, 6)" strokeWidth={3}>
        <circle data-part="inherited" cx={12} cy={12} r={8} />
        <circle data-part="own" cx={12} cy={12} r={4} fill="rgb(7, 8, 9)" />
      </svg>
    </Icon>
  </main>
);

/** Every prop that takes an icon, in each size, with each of the kinds. */
export const ConsumersHarness = ({
  kinds,
  loading = false,
}: {
  kinds: (CustomIconKind | 'named')[];
  loading?: boolean;
}) => (
  <main style={{ display: 'grid', justifyItems: 'start', gap: '8px' }}>
    <Suspense>
      {kinds.flatMap((kind) =>
        (['sm', 'md', 'lg'] as const).map((size) => (
          <div key={`${kind} ${size}`} data-testid={`${kind} ${size}`}>
            <Button size={size} iconLeft={sourceOf(kind)} iconRight={sourceOf(kind)} loading={loading}>
              Launch
            </Button>
            <IconButton size={size} icon={sourceOf(kind)} label="Fly" loading={loading} />
          </div>
        ))
      )}
    </Suspense>
  </main>
);

export const MenuHarness = ({ kinds }: { kinds: (CustomIconKind | 'named')[] }) => (
  <main>
    <Suspense>
      <DropdownMenu defaultOpen trigger={<Button>Actions</Button>}>
        {kinds.map((kind) => (
          <DropdownMenuItem key={kind} icon={sourceOf(kind)}>
            {`Launch ${kind}`}
          </DropdownMenuItem>
        ))}
      </DropdownMenu>
    </Suspense>
  </main>
);
