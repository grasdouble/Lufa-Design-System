/**
 * Values the validator accepts although they break a rule.
 *
 * An exception covers one value of one property in one file, never a whole file or rule. For a
 * generated stylesheet, `file` is its `.utilities.config.cjs`. The run fails when an exception has
 * no reason, or when nothing needs it any more.
 *
 * @type {{ file: string, property: string, value: string, reason: string }[]}
 */
export const exceptions = [
  ...['56.25%', '75%', '42.857%', '66.667%', '177.778%', '133.333%'].map((value) => ({
    file: 'src/foundation/AspectRatio/aspect-ratio.utilities.config.cjs',
    property: 'padding-top',
    value,
    reason: 'The height of a media ratio relative to its width, not a design value.',
  })),

  ...[
    ['width', '100vw'],
    ['margin-left', '50vw'],
    ['margin-right', '50vw'],
  ].map(([property, value]) => ({
    file: 'src/foundation/Bleed/bleed.utilities.config.cjs',
    property,
    value,
    reason: 'ADR-012: a full bleed is as wide as the viewport, which no token can express.',
  })),

  ...['margin-inline', 'margin-block'].flatMap((property) =>
    [4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96].map((step) => ({
      file: 'src/foundation/Bleed/bleed.utilities.config.cjs',
      property,
      value: `--lufa-primitive-spacing-${step}`,
      reason: 'ADR-012: the numeric API of Bleed maps to the primitive spacing scale on purpose.',
    }))
  ),

  ...[
    ['font-family', 'body-font-family'],
    ['font-family', 'heading-font-family'],
    ['font-family', 'code-font-family'],
    ['font-weight', 'body-font-weight'],
    ['font-weight', 'medium-font-weight'],
    ['font-weight', 'strong-font-weight'],
    ['font-weight', 'heading-font-weight'],
  ].map(([property, name]) => ({
    file: 'src/content/Text/text.utilities.config.cjs',
    property,
    value: `--lufa-core-typography-${name}`,
    reason: 'Core typography tokens are the scoped override point.',
  })),

  {
    file: 'src/interaction/Textarea/textarea.utilities.config.cjs',
    property: 'min-height',
    value: '1lh',
    reason: 'One line of the text of the control, to turn the `rows` prop into a height.',
  },
  {
    file: 'src/interaction/ChoiceControl/choice-control.utilities.config.cjs',
    property: '--choice-line',
    value: '1lh',
    reason: 'One line of the label, to center the box on the first one.',
  },

  ...[
    ['Tooltip/tooltip', 'max-width', '100vw'],
    ['Popover/popover', 'max-width', '100vw'],
    ['Popover/popover', 'max-height', '100dvh'],
    ['DropdownMenu/dropdown-menu', 'max-width', '100vw'],
    ['DropdownMenu/dropdown-menu', 'max-height', '100dvh'],
  ].map(([name, property, value]) => ({
    file: `src/overlay/${name}.utilities.config.cjs`,
    property,
    value,
    reason: 'A surface in the top layer must fit in the viewport, which no token can express.',
  })),
];
