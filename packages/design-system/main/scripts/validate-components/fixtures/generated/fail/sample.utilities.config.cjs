module.exports = {
  component: 'Sample',
  outputFile: 'Sample.module.css',
  base: {
    border: '1px solid transparent', // expect: HARD_CODED_DIMENSION 1px
  },
  utilities: {
    padding: {
      property: 'padding',
      values: {
        none: '--lufa-primitive-spacing-0', // expect: PRIMITIVE_TOKEN --lufa-primitive-spacing-0
        compact: '--lufa-semantic-ui-spacing-compact',
      },
    },
    type: {
      property: ['border-width', 'border-style'],
      values: {
        solid: ['0', 'none'],
        outline: [
          '2px', // expect: HARD_CODED_DIMENSION 2px
          'solid',
        ],
      },
    },
    // expect-next: HARD_CODED_DIMENSION 3px
    computed: { property: 'gap', values: Object.fromEntries([['sm', '3px']]) },
  },
  custom: {
    'sample[data-kind="wide"]': {
      width: '100vw', // expect: HARD_CODED_DIMENSION 100vw
    },
  },
  compounds: [
    {
      selector: '.sample.solid',
      properties: { color: 'currentColor' },
      states: {
        ':hover': {
          color: '#000', // expect: HARD_CODED_COLOR #000
        },
      },
    },
  ],
  selectors: [
    {
      selector: '.sample',
      media: '(prefers-reduced-motion: reduce)',
      properties: {
        'transition-duration': '1ms', // expect: HARD_CODED_DURATION 1ms
      },
    },
  ],
  keyframes: [
    {
      name: 'grow',
      steps: {
        to: {
          width: '4px', // expect: HARD_CODED_DIMENSION 4px
        },
      },
    },
  ],
};
