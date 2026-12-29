/**
 * Type Tests for the shared words of `align` and `justify`
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import type { LayoutAlign, LayoutJustify } from '../utils';
import { Cluster, Flex, Grid, Stack } from '../foundation';

/** One value goes to every layout. */
export function SharedWordTests({ align, justify }: { align: LayoutAlign; justify: LayoutJustify }) {
  <Stack align={align} justify={justify} />;
  <Flex align={align} justify={justify} />;
  <Cluster align={align} justify={justify} />;
  // The items of a grid have no space to share out: `justify` places each one in its cell.
  <Grid align={align} justify="stretch" />;

  // @ts-expect-error Grid does not distribute.
  <Grid justify="space-between" />;
  // @ts-expect-error Not a word of the vocabulary.
  <Stack justify="between" />;
}

export function PreviousWordTests() {
  <Flex justify="between" />;
  <Flex justify="around" />;
  <Flex justify="evenly" />;
  <Cluster align="flex-start" justify="flex-end" />;
  <Cluster align="flex-end" justify="flex-start" />;

  // @ts-expect-error Never a word of Flex.
  <Flex justify="flex-start" />;
  // @ts-expect-error Never a word of Cluster.
  <Cluster justify="between" />;
}
