import { memo } from 'react';

type WidgetOptions = {
  label: string; // expect: MISSING_PROP_DESCRIPTION label
};

interface PanelBase {
  heading: string; // expect: MISSING_PROP_DESCRIPTION heading
}

interface PanelSettings extends PanelBase {
  /** Documented prop. */
  open: boolean;
}

type Variation =
  | {
      /** Documented discriminant. */
      kind: 'text';
      text: string; // expect: MISSING_PROP_DESCRIPTION text
    }
  | {
      /** Documented discriminant. */
      kind: 'count';
      count: number; // expect: MISSING_PROP_DESCRIPTION count
    };

type Conditional<T> = T extends string
  ? {
      whenString: T; // expect: MISSING_PROP_DESCRIPTION whenString
    }
  : {
      whenOther: T; // expect: MISSING_PROP_DESCRIPTION whenOther
    };

/** Accessibility contract: adds no role or keyboard behavior. */
export const Widget = memo(({ label }: WidgetOptions) => <i>{label}</i>);

/** Accessibility contract: adds no role or keyboard behavior. */
export function Panel({ heading }: PanelSettings) {
  return <i>{heading}</i>;
}

/** Accessibility contract: adds no role or keyboard behavior. */
export const Varied = (props: Variation) => <i>{props.kind}</i>;

/** Accessibility contract: adds no role or keyboard behavior. */
export const Either = <T,>(props: Conditional<T>) => <i>{Object.keys(props).length}</i>;

/** Accessibility contract: adds no role or keyboard behavior. */
export default function Inline({
  size,
}: {
  size: number; // expect: MISSING_PROP_DESCRIPTION size
}) {
  return <i>{size}</i>;
}

/** Accessibility contract: adds no role or keyboard behavior. */
// expect-next: MISSING_PROP_DESCRIPTION start | MISSING_PROP_DESCRIPTION end
export const Mapped = (props: Record<'start' | 'end', string>) => <i>{props.start}</i>;
