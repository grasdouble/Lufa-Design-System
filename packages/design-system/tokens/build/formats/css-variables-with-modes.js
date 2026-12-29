/**
 * Mode values as written in the token source.
 *
 * Style Dictionary also resolves references inside $extensions, always to the light value, so the
 * transformed copy is wrong for a mode value that references a token which itself changes by mode.
 */
export const getModes = (token) => token.original?.$extensions?.lufa?.modes;

/**
 * Custom format: CSS with multi-mode support (Simplified)
 *
 * Generates [data-theme] for the tokens that are the same in every mode, then [data-mode] selectors
 * with the light, dark, and high-contrast values of the others.
 *
 * Infers mode-awareness from presence of 'modes' object (no modeAware flag needed).
 * Light mode is implicit ($value), only dark and high-contrast need to be in modes.
 *
 * @see ADR-013: Token Metadata Simplification
 */
export const cssVariablesWithModes = {
  name: 'css/variables-with-modes',
  format: ({ dictionary, options }) => {
    const prefix = options.prefix || 'lufa';
    const { outputReferences } = options;

    // Helper: Resolve token value or reference (handles multiple {ref} in one value)
    const formatValue = (token) => {
      if (
        outputReferences &&
        token.original.$value &&
        typeof token.original.$value === 'string' &&
        token.original.$value.includes('{')
      ) {
        // Handle single or multiple {ref} in one value
        return token.original.$value.replace(/\{([^}]+)\}/g, (_, refContent) => {
          const refPath = refContent.split('.');
          return `var(--${prefix}-${refPath.join('-')})`;
        });
      }
      // Return the transformed value (SD v5: lives in token.$value after transforms, token.value is undefined)
      // Fallback chain: transformed $value → legacy value → original $value (raw)
      return token.$value ?? token.value ?? token.original?.$value;
    };

    // Helper: Check if token has modes (mode-aware is inferred)
    const hasModes = (token) => {
      const modes = getModes(token);
      return modes && typeof modes === 'object' && Object.keys(modes).length > 0;
    };

    // Separate tokens with and without modes
    const tokensWithModes = [];
    const tokensWithoutModes = [];

    dictionary.allTokens.forEach((token) => {
      if (hasModes(token)) {
        const modes = getModes(token);
        tokensWithModes.push({ token, modes });
      } else {
        tokensWithoutModes.push(token);
      }
    });

    let output = '/**\n * Do not edit directly, this file was auto-generated.\n */\n\n';

    const declareValue = (token) => {
      const comment = token.$description ? ` /** ${token.$description} */` : '';
      return `  --${prefix}-${token.path.join('-')}: ${formatValue(token)};${comment}\n`;
    };

    // 1. Tokens without modes. Only [data-theme], so that a theme can override them with
    // [data-theme='name'] in light mode too: [data-mode='light'] would raise their specificity.
    output += `[data-theme] {\n${tokensWithoutModes.map(declareValue).join('')}}\n\n`;

    if (tokensWithModes.length > 0) {
      // 2. Light mode ($value), with or without data-mode
      output += `[data-theme],\n[data-theme][data-mode='light'] {\n${tokensWithModes
        .map(({ token }) => declareValue(token))
        .join('')}}\n\n`;

      // 3. Dark mode
      output += "[data-theme][data-mode='dark'] {\n";
      tokensWithModes.forEach(({ token, modes }) => {
        const cssVarName = `--${prefix}-${token.path.join('-')}`;
        let darkValue = modes.dark;

        if (!darkValue) {
          console.warn(`⚠️  Token ${token.path.join('.')} has modes but missing 'dark' - using $value`);
          darkValue = formatValue(token);
        }

        // Resolve reference if needed (handles multiple {ref} in one value)
        if (typeof darkValue === 'string' && darkValue.includes('{')) {
          darkValue = darkValue.replace(/\{([^}]+)\}/g, (_, refContent) => {
            const refPath = refContent.split('.');
            return `var(--${prefix}-${refPath.join('-')})`;
          });
        }

        output += `  ${cssVarName}: ${darkValue};\n`;
      });
      output += '}\n\n';

      // 4. High contrast mode (optional - fallback to dark if missing)
      output += "[data-theme][data-mode='high-contrast'] {\n";
      tokensWithModes.forEach(({ token, modes }) => {
        const cssVarName = `--${prefix}-${token.path.join('-')}`;
        let highContrastValue = modes['high-contrast'];

        // If no high-contrast, fallback to dark mode
        if (!highContrastValue) {
          highContrastValue = modes.dark;
        }

        // Resolve reference if needed
        if (typeof highContrastValue === 'string' && highContrastValue.includes('{')) {
          highContrastValue = highContrastValue.replace(/\{([^}]+)\}/g, (_, refContent) => {
            const refPath = refContent.split('.');
            return `var(--${prefix}-${refPath.join('-')})`;
          });
        }

        output += `  ${cssVarName}: ${highContrastValue};\n`;
      });
      output += '}\n';
    }

    return output;
  },
};
