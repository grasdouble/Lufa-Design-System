import type { MountResult } from '@playwright/experimental-ct-react';
import { expect } from '@playwright/experimental-ct-react';

type Locator = ReturnType<MountResult['locator']>;

/** CSS declarations an element must compute to. Values are CSS, so token references stay readable. */
export type Declarations = Record<string, string>;

/** One rendered element, found by its test id, and what it must look like. */
export type StyleCase = { id: string; styles: Declarations };

export const token = (name: string): string => `var(--lufa-${name})`;

/** The semantic spacing scale shared by the layout components. */
export const SPACING = {
  tight: token('semantic-ui-spacing-tight'),
  compact: token('semantic-ui-spacing-compact'),
  default: token('semantic-ui-spacing-default'),
  comfortable: token('semantic-ui-spacing-comfortable'),
  spacious: token('semantic-ui-spacing-spacious'),
} as const;

/** The spacing scale of the props that also accept `none`. */
export const SPACING_OR_NONE = { none: '0px', ...SPACING } as const;

/** What `grow` must do: fill the parent, and shrink below the content size. */
export const GROW: Declarations = { flex: '1 1 auto', height: '100%', 'min-height': '0px', 'min-width': '0px' };

/** A style case together with the props that must produce it. */
export type PropCase<Props> = StyleCase & { props: Partial<Props> };

type PropValue<Props, Prop extends keyof Props> = Extract<Props[Prop], string | number>;

/**
 * Builds one case per value of a prop. The table must list every value the prop accepts,
 * so a value added to the component does not go untested.
 */
export function casesFor<Props>() {
  return <Prop extends keyof Props & string>(
    prop: Prop,
    values: Record<PropValue<Props, Prop>, string>,
    declare: string | ((value: string) => Declarations)
  ): (StyleCase & { props: Pick<Props, Prop> })[] =>
    Object.entries<string>(values).map(([key, value]) => ({
      id: `${prop}=${key}`,
      props: { [prop]: /^\d+$/.test(key) ? Number(key) : key } as unknown as Pick<Props, Prop>,
      styles: typeof declare === 'string' ? { [declare]: value } : declare(value),
    }));
}

/**
 * Applies the expected declarations to a probe next to the element and lists the computed styles
 * that differ. The browser resolves both sides, so no pixel or color is copied from the tokens.
 * An undefined token is a problem too, because it would make both sides fall back to the same value.
 */
const styleProblems = (locator: Locator, styles: Declarations): Promise<string[]> =>
  locator.evaluate((element, declarations) => {
    const found: string[] = [];
    const computed = getComputedStyle(element);
    const probe = document.createElement('div');
    probe.style.flexShrink = '0'; // Keeps its size next to an element inside a flex container.
    for (const [property, value] of Object.entries(declarations)) {
      for (const [, name] of value.matchAll(/var\((--[\w-]+)\)/g)) {
        if (!computed.getPropertyValue(name)) found.push(`${name} is not defined`);
      }
      probe.style.setProperty(property, value);
      if (!probe.style.getPropertyValue(property)) found.push(`"${property}: ${value}" is not valid CSS`);
    }
    const actual = Object.keys(declarations).map((property) => computed.getPropertyValue(property));
    element.after(probe);
    const expected = getComputedStyle(probe);
    Object.keys(declarations).forEach((property, index) => {
      const value = expected.getPropertyValue(property);
      if (actual[index] !== value) found.push(`${property} is "${actual[index]}", expected "${value}"`);
    });
    probe.remove();
    return found;
  }, styles);

/** Checks the computed styles of one element, waiting for its transitions to end. */
export async function expectStyle(locator: Locator, styles: Declarations): Promise<void> {
  await expect.poll(() => styleProblems(locator, styles)).toEqual([]);
}

/** Checks the computed styles of a whole table and reports every mismatch at once. */
export async function expectStyles(container: Locator, cases: StyleCase[]): Promise<void> {
  const mismatches: string[] = [];
  for (const { id, styles } of cases) {
    const problems = await styleProblems(container.getByTestId(id), styles);
    mismatches.push(...problems.map((problem) => `${id}: ${problem}`));
  }
  expect(mismatches).toEqual([]);
}
