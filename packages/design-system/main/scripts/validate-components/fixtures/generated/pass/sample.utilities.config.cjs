module.exports = {
  component: 'Sample',
  outputFile: 'Sample.module.css',
  base: { display: 'flex' },
  utilities: {
    padding: {
      property: 'padding',
      values: { none: '0', compact: '--lufa-semantic-ui-spacing-compact' },
    },
  },
  selectors: [
    { selector: '.sample', media: '(forced-colors: active)', properties: { color: 'CanvasText' } },
    {
      selector: '.visually-hidden',
      properties: {
        position: 'absolute',
        width: '1px',
        height: '1px',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
      },
    },
  ],
};
