import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars: SidebarsConfig = {
  docs: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      items: [
        'getting-started/installation',
        'getting-started/theming',
        'getting-started/usage',
        'getting-started/bundlers',
      ],
    },
    {
      type: 'category',
      label: 'Tokens',
      items: ['tokens/colors', 'tokens/typography', 'tokens/spacing', 'tokens/shadows'],
    },
    'accessibility',
    {
      type: 'link',
      label: '🎨 Interactive Playground',
      href: '/playground',
    },
    {
      type: 'category',
      label: 'Guides',
      items: ['guides/contributing', 'guides/testing', 'guides/migration', 'guides/component-documentation-template'],
    },
    {
      type: 'category',
      label: 'Components',
      collapsed: false,
      items: [
        'components/overview',
        {
          type: 'category',
          label: 'Foundation',
          collapsed: false,
          items: [
            'foundation/box',
            'foundation/center',
            'foundation/container',
            'foundation/flex',
            'foundation/grid',
            'foundation/stack',
            'foundation/divider',
            'foundation/aspect-ratio',
            'foundation/cluster',
            'foundation/bleed',
          ],
        },
        {
          type: 'category',
          label: 'Content',
          collapsed: false,
          items: ['content/badge', 'content/icon', 'content/link', 'content/table', 'content/text'],
        },
        {
          type: 'category',
          label: 'Interaction',
          collapsed: false,
          items: [
            'interaction/accordion',
            'interaction/button',
            'interaction/checkbox',
            'interaction/form-field',
            'interaction/icon-button',
            'interaction/input',
            'interaction/label',
            'interaction/radio-group',
            'interaction/select',
            'interaction/switch',
            'interaction/textarea',
          ],
        },
        {
          type: 'category',
          label: 'Feedback',
          collapsed: false,
          items: ['feedback/alert', 'feedback/spinner', 'feedback/toaster'],
        },
        {
          type: 'category',
          label: 'Overlay',
          collapsed: false,
          items: ['overlay/dropdown-menu', 'overlay/modal', 'overlay/popover', 'overlay/tooltip'],
        },
        {
          type: 'category',
          label: 'Composition',
          collapsed: false,
          items: ['composition/card'],
        },
        {
          type: 'category',
          label: 'Navigation',
          collapsed: false,
          items: ['navigation/breadcrumb', 'navigation/dot-nav', 'navigation/pagination', 'navigation/tabs'],
        },
        {
          type: 'category',
          label: 'Utility',
          collapsed: false,
          items: ['utility/portal', 'utility/visually-hidden'],
        },
      ],
    },
    {
      type: 'category',
      label: 'Hooks',
      items: ['hooks/use-scroll-spy'],
    },
    'changelog',
  ],
};

export default sidebars;
