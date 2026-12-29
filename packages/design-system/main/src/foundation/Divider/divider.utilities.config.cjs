/**
 * CSS Utilities Configuration for Divider Component
 *
 * This configuration defines the utility classes for the Divider component.
 * Classes are generated based on orientation, emphasis, spacing, and lineStyle combinations.
 *
 * Generated CSS will be in Divider.module.css
 */

module.exports = {
  component: 'Divider',
  outputFile: 'Divider.module.css',

  // Base styles applied to all dividers
  base: {
    border: '0',
    '--divider-color': 'var(--lufa-component-divider-emphasis-default-color)',
    '--divider-thickness': 'var(--lufa-component-divider-emphasis-default-thickness)',
    '--divider-spacing': 'var(--lufa-component-divider-spacing-default)',
  },

  utilities: {
    // ==========================================
    // ORIENTATION - Horizontal or Vertical
    // ==========================================
    orientation: {
      property: ['width', 'height', 'display', 'margin-block', 'margin-inline'],
      values: {
        horizontal: ['100%', 'var(--divider-thickness)', 'block', 'var(--divider-spacing)', '0'],
        vertical: ['var(--divider-thickness)', '100%', 'inline-block', '0', 'var(--divider-spacing)'],
      },
    },

    // ==========================================
    // EMPHASIS - Combined color + thickness
    // ==========================================
    emphasis: {
      property: ['--divider-color', '--divider-thickness'],
      values: {
        subtle: [
          'var(--lufa-component-divider-emphasis-subtle-color)',
          'var(--lufa-component-divider-emphasis-subtle-thickness)',
        ],
        default: [
          'var(--lufa-component-divider-emphasis-default-color)',
          'var(--lufa-component-divider-emphasis-default-thickness)',
        ],
        moderate: [
          'var(--lufa-component-divider-emphasis-moderate-color)',
          'var(--lufa-component-divider-emphasis-moderate-thickness)',
        ],
        strong: [
          'var(--lufa-component-divider-emphasis-strong-color)',
          'var(--lufa-component-divider-emphasis-strong-thickness)',
        ],
        bold: [
          'var(--lufa-component-divider-emphasis-bold-color)',
          'var(--lufa-component-divider-emphasis-bold-thickness)',
        ],
      },
    },

    // ==========================================
    // SPACING - Margin on both sides of the line, applied on the axis set by the orientation
    // ==========================================
    spacing: {
      property: '--divider-spacing',
      values: {
        compact: 'var(--lufa-component-divider-spacing-compact)',
        default: 'var(--lufa-component-divider-spacing-default)',
        comfortable: 'var(--lufa-component-divider-spacing-comfortable)',
      },
    },

    // ==========================================
    // LINE STYLE - Solid or Dashed
    // ==========================================
    'line-style': {
      property: 'background-color',
      values: {
        solid: 'var(--divider-color)',
        dashed: 'transparent',
      },
    },
  },

  // Custom classes that don't fit the utility pattern
  custom: {
    // Override for horizontal + dashed combination (uses --divider-color CSS variable)
    'orientation-horizontal.line-style-dashed': {
      'background-image':
        'repeating-linear-gradient(to right, var(--divider-color) 0, var(--divider-color) var(--lufa-component-divider-dash-size), transparent var(--lufa-component-divider-dash-size), transparent var(--lufa-component-divider-dash-gap))',
    },
    // Override for vertical + dashed combination (uses --divider-color CSS variable)
    'orientation-vertical.line-style-dashed': {
      'background-image':
        'repeating-linear-gradient(to bottom, var(--divider-color) 0, var(--divider-color) var(--lufa-component-divider-dash-size), transparent var(--lufa-component-divider-dash-size), transparent var(--lufa-component-divider-dash-gap))',
    },
  },

  selectors: [
    {
      comment: 'Forced colors remove author backgrounds and gradients; keep them, drawn in a system color',
      selector: '.divider',
      media: '(forced-colors: active)',
      properties: {
        '--divider-color': 'CanvasText',
        'forced-color-adjust': 'none',
      },
    },
  ],
};
