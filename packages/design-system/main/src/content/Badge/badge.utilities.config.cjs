/**
 * Badge Component - Utility Classes Configuration
 *
 * This configuration defines all utility classes that will be generated
 * for the Badge component. The script `generate-utilities.js` reads this
 * file and generates Badge.module.css automatically.
 *
 * Architecture: Single-dimensional design
 * - VARIANT: Semantic color intention (default, success, danger, warning, info)
 * - SIZE: Dimensions and padding (compact, default, large)
 * - DOT: Optional notification dot indicator
 *
 * @see packages/design-system/main/scripts/generate-utilities.js
 */

module.exports = {
  component: 'Badge',
  outputFile: 'Badge.module.css',

  // Base CSS for the component (non-utility fundamental styles)
  base: {
    display: 'inline-flex',
    'align-items': 'center',
    gap: 'var(--lufa-semantic-ui-spacing-tight)', // 4px gap between dot and content
    'font-family': 'inherit',
    'font-weight': 'var(--lufa-semantic-typography-font-weight-medium)',
    'line-height': '1',
    'text-align': 'center',
    'white-space': 'nowrap',
    'border-radius': 'var(--lufa-component-badge-border-radius)', // Pill shape (full)
    border: 'var(--lufa-semantic-ui-border-width-thin) solid transparent', // Reserve space for optional border (default variant uses it)
    'user-select': 'none',
  },

  utilities: {
    // ==========================================
    // VARIANT - Semantic Color Intention (5 values)
    // ==========================================
    variant: {
      property: ['background-color', 'color', 'border-color'],
      values: {
        default: [
          'var(--lufa-component-badge-variant-default-background)',
          'var(--lufa-component-badge-variant-default-text)',
          'var(--lufa-component-badge-variant-default-border)',
        ],
        success: [
          'var(--lufa-component-badge-variant-success-background)',
          'var(--lufa-component-badge-variant-success-text)',
          'var(--lufa-component-badge-variant-success-border)',
        ],
        danger: [
          'var(--lufa-component-badge-variant-error-background)',
          'var(--lufa-component-badge-variant-error-text)',
          'var(--lufa-component-badge-variant-error-border)',
        ],
        warning: [
          'var(--lufa-component-badge-variant-warning-background)',
          'var(--lufa-component-badge-variant-warning-text)',
          'var(--lufa-component-badge-variant-warning-border)',
        ],
        info: [
          'var(--lufa-component-badge-variant-info-background)',
          'var(--lufa-component-badge-variant-info-text)',
          'var(--lufa-component-badge-variant-info-border)',
        ],
      },
    },

    // ==========================================
    // SIZES - Dimensions and Padding
    // ==========================================
    size: {
      property: ['padding-block', 'padding-inline', 'font-size'],
      values: {
        sm: [
          'var(--lufa-component-badge-padding-compact-block)', // 2px
          'var(--lufa-component-badge-padding-compact-inline)', // 6px
          'var(--lufa-component-badge-font-size-compact)', // 10px
        ],
        md: [
          'var(--lufa-component-badge-padding-default-block)', // 4px
          'var(--lufa-component-badge-padding-default-inline)', // 8px
          'var(--lufa-component-badge-font-size-default)', // 12px
        ],
        lg: [
          'var(--lufa-component-badge-padding-large-block)', // 6px
          'var(--lufa-component-badge-padding-large-inline)', // 12px
          'var(--lufa-component-badge-font-size-large)', // 14px
        ],
      },
    },
  },

  // ==========================================
  // CUSTOM CLASSES - Non-utility specific styles
  // ==========================================
  custom: {
    // Badge content wrapper (for proper spacing with dot)
    'badge-content': {
      display: 'inline-block',
    },

    // Dot indicator
    'badge-dot': {
      display: 'inline-block',
      width: 'var(--lufa-component-badge-dot-size)', // 6px
      height: 'var(--lufa-component-badge-dot-size)',
      'border-radius': '50%',
      'background-color': 'currentColor',
      'flex-shrink': '0',
    },

    // Badge with dot (tighter padding on the side of the dot for visual balance)
    'badge-with-dot': {
      'padding-inline-start': 'var(--lufa-semantic-ui-spacing-tight)', // Slightly less than default padding
    },
  },

  selectors: [
    {
      comment: 'Forced colors remove author backgrounds; a system color keeps the dot visible',
      selector: '.badge-dot',
      media: '(forced-colors: active)',
      properties: {
        'background-color': 'CanvasText',
      },
    },
  ],
};
