import path from 'node:path';
import ts from 'typescript';

import { createClientDirectiveCheck } from './check-client-directive.mjs';
import { checkValue } from './check-values.mjs';

const CONTRACT = /Accessibility contract:\s*(\S[\s\S]*)/i;

/**
 * What AGENTS.md asks each contract to state, including when there is nothing to do ("adds no role
 * or keyboard behavior"). It also asks for assumptions about the consumer's markup, but only "any":
 * a contract without one may be complete, so a script cannot tell.
 */
const CONTRACT_TOPICS = [
  { value: 'keyboard interactions', pattern: /\bkeyboard\b|\btab (?:stop|order)\b/i },
  { value: 'ARIA role', pattern: /\broles?\b|\baria\b/i },
];

/** Style properties to which React adds `px` when the value is a number. */
const PIXEL_PROPERTY =
  /^(?:(?:min|max)?(?:width|height|inlineSize|blockSize)|(?:margin|padding|inset|scrollMargin|scrollPadding)\w*|top|right|bottom|left|(?:row|column)?gap|fontSize|letterSpacing|wordSpacing|textIndent|flexBasis|outline(?:Width|Offset)|border\w*(?:Width|Radius|Spacing))$/i;

const COLOR_PROPERTY = /color|background|border|outline|shadow|fill|stroke/i;

function createProgram(directory, files) {
  const configFile = ts.findConfigFile(directory, ts.sys.fileExists);
  if (!configFile) throw new Error(`No tsconfig.json found for ${directory}`);
  const { config, error } = ts.readConfigFile(configFile, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, path.dirname(configFile), { noEmit: true }, configFile);
  // "No inputs were found" is expected: the files come from the scanned directory.
  const failure = error ?? parsed.errors.find(({ code }) => code !== 18003);
  if (failure) throw new Error(ts.flattenDiagnosticMessageText(failure.messageText, '\n'));
  return ts.createProgram(files, parsed.options);
}

const locate = (node, position = node.getStart()) => {
  const source = node.getSourceFile();
  return { file: source.fileName, line: source.getLineAndCharacterOfPosition(position).line + 1 };
};

const descriptions = (node) =>
  ts
    .getJSDocCommentsAndTags(node)
    .filter(ts.isJSDoc)
    .map(({ comment }) => ts.getTextOfJSDocComment(comment)?.trim())
    .filter(Boolean);

const contractIn = (text) => CONTRACT.exec(text)?.[1];

/** The JSDoc comments above a statement. TypeScript only attaches the last one to the declaration. */
const commentsAbove = (statement) => {
  const source = statement.getSourceFile();
  return (ts.getLeadingCommentRanges(source.text, statement.pos) ?? [])
    .map(({ pos, end }) => ({ pos, text: source.text.slice(pos, end) }))
    .filter(({ text }) => text.startsWith('/**'))
    .map(({ pos, text }) => ({ pos, text: text.replace(/^\s*\*(?:\/| ?)|\*\/$/gm, '') }));
};

/** The exported declaration, then each function it wraps: `forwardRef(Impl)`, `memo(forwardRef(Impl))`. */
function componentDeclarations(declaration, checker) {
  const declarations = [declaration];
  let expression = declaration.initializer ?? declaration.expression;
  while (expression) {
    expression = ts.skipOuterExpressions(expression);
    if (ts.isCallExpression(expression)) {
      expression = expression.arguments[0];
    } else if (ts.isIdentifier(expression)) {
      const wrapped = checker.getSymbolAtLocation(expression)?.valueDeclaration;
      if (!wrapped || declarations.includes(wrapped)) break;
      declarations.push(wrapped);
      expression = wrapped.initializer;
    } else {
      break;
    }
  }
  return declarations;
}

/** One entry per call signature of a component, none for any other value. */
function componentSignatures(type, checker) {
  // A React context is callable too, but it is not a component of the design system.
  if (checker.getPropertyOfType(type, 'Provider')) return [];
  const isClassComponent = (signature) => checker.getPropertyOfType(signature.getReturnType(), 'render');
  return [...type.getCallSignatures(), ...type.getConstructSignatures().filter(isClassComponent)];
}

function readExports(source, checker) {
  const module = checker.getSymbolAtLocation(source);
  const components = [];
  const propTypes = [];

  for (const exported of module ? checker.getExportsOfModule(module) : []) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    // A re-export is checked in the file that declares it.
    const declaration = symbol.declarations?.find((node) => node.getSourceFile() === source);
    if (!declaration) continue;

    const name = exported.name === 'default' ? (declaration.name?.text ?? 'Default') : exported.name;
    if (symbol.flags & ts.SymbolFlags.Value && /^[A-Z]/.test(name)) {
      const signatures = componentSignatures(checker.getTypeOfSymbolAtLocation(symbol, declaration), checker);
      if (signatures.length > 0) {
        components.push({ name, declaration, signatures, sources: componentDeclarations(declaration, checker) });
      }
    }
    if (symbol.flags & ts.SymbolFlags.Type && name.endsWith('Props')) {
      propTypes.push({ name, declaration, type: checker.getDeclaredTypeOfSymbol(symbol) });
    }
  }
  return { components, propTypes };
}

function createPropCheck(program, checker, report) {
  const seen = new Set();
  const isLocal = (node) => {
    const source = node.getSourceFile();
    return !program.isSourceFileFromExternalLibrary(source) && !program.isSourceFileDefaultLibrary(source);
  };
  const reportMissing = (location, prop, owner) =>
    report({
      ...location,
      rule: 'MISSING_PROP_DESCRIPTION',
      value: prop,
      message: `Prop "${prop}" of ${owner} has no JSDoc description.`,
    });

  return function checkProps(type, owner, declaration) {
    // Only common props are visible on a union, and none on an unresolved conditional type.
    if (type.isUnionOrIntersection()) {
      for (const member of type.types) checkProps(member, owner, declaration);
      return;
    }
    if (type.flags & ts.TypeFlags.Conditional) {
      const { trueType, falseType } = type.root.node;
      for (const branch of [trueType, falseType]) {
        checkProps(checker.getTypeFromTypeNode(branch), owner, declaration);
      }
      return;
    }
    for (const prop of checker.getPropertiesOfType(type)) {
      if (!prop.declarations) reportMissing(locate(declaration), prop.name, owner);
      for (const node of prop.declarations ?? []) {
        if (seen.has(node) || !isLocal(node)) continue;
        seen.add(node);
        if (descriptions(node).length > 0) continue;
        const named = ts.findAncestor(
          node,
          (parent) => ts.isTypeAliasDeclaration(parent) || ts.isInterfaceDeclaration(parent)
        );
        reportMissing(locate(node), prop.name, named?.name.text ?? owner);
      }
    }
  };
}

function checkContract({ name, declaration, sources }, source, componentNodes, report) {
  const location = locate(declaration);
  let contract = sources.flatMap(descriptions).map(contractIn).find(Boolean);

  if (!contract) {
    const elsewhere = source.statements
      // The last comment above a component belongs to it, possibly to another one of the same file.
      .flatMap((statement) => commentsAbove(statement).slice(0, componentNodes.has(statement) ? -1 : undefined))
      .find(({ text }) => contractIn(text));
    if (!elsewhere) {
      report({
        ...location,
        rule: 'MISSING_A11Y_CONTRACT',
        value: name,
        message: `${name} has no "Accessibility contract:" in the JSDoc of the component.`,
      });
      return;
    }
    contract = contractIn(elsewhere.text);
    report({
      ...location,
      rule: 'MISPLACED_A11Y_CONTRACT',
      value: name,
      message: `The accessibility contract of ${name} is at line ${locate(source, elsewhere.pos).line}, outside the JSDoc of the component. Move it there.`,
    });
  }

  for (const { value, pattern } of CONTRACT_TOPICS) {
    if (pattern.test(contract)) continue;
    report({
      ...location,
      rule: 'INCOMPLETE_A11Y_CONTRACT',
      value,
      message: `The accessibility contract of ${name} does not state its ${value}, or that it has none.`,
    });
  }
}

/** Inline styles bypass the stylesheet check, so the strings of a component follow the same rules. */
function checkInlineValues(source, report) {
  const visit = (node, property, inStyle) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return;

    if (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) {
      property = node.name.text ?? node.name.getText();
      inStyle ||= ts.isJsxAttribute(node) && property === 'style';
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
      for (const { index, ...finding } of checkValue(node.text, {
        property,
        keywords: COLOR_PROPERTY.test(property),
      })) {
        report({ ...finding, ...locate(node, node.getStart() + 1 + index), property });
      }
    }
    // The operands of a computed value are not lengths by themselves.
    if (ts.isTemplateExpression(node) || ts.isBinaryExpression(node) || ts.isCallExpression(node)) inStyle = false;
    if (inStyle && ts.isNumericLiteral(node)) {
      const sign = ts.isPrefixUnaryExpression(node.parent) ? '-' : '';
      const value = `${sign}${node.text}${PIXEL_PROPERTY.test(property) ? 'px' : ''}`;
      for (const { rule, value: literal, message } of checkValue(value, { property })) {
        report({ ...locate(node), rule, value: literal, message, property });
      }
    }
    ts.forEachChild(node, (child) => visit(child, property, inStyle));
  };
  visit(source, '', false);
}

/** Checks the types, documentation, client directive and inline values of the components in `files`. */
export function checkComponents(directory, files) {
  const program = createProgram(directory, files);
  const checker = program.getTypeChecker();
  const errors = [];
  const warnings = [];
  const reportError = (finding) => errors.push(finding);
  const checkProps = createPropCheck(program, checker, reportError);
  const checkClientDirective = createClientDirectiveCheck(checker, reportError);

  for (const file of files) {
    const source = program.getSourceFile(file);

    for (const statement of source.statements) {
      // An unresolved type is `any`: its props would be skipped without notice.
      if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
      const specifier = statement.moduleSpecifier;
      if (specifier.text.endsWith('.css') || checker.getSymbolAtLocation(specifier)) continue;
      reportError({
        ...locate(statement),
        rule: 'UNRESOLVED_IMPORT',
        value: specifier.text,
        message: `Cannot resolve "${specifier.text}", so the props that depend on it cannot be checked.`,
      });
    }

    const { components, propTypes } = readExports(source, checker);
    const componentNodes = new Set(
      components.flatMap(({ sources }) =>
        sources.map((node) => ts.findAncestor(node, (parent) => parent.parent === source))
      )
    );

    for (const { name, declaration, type } of propTypes) checkProps(type, name, declaration);
    for (const component of components) {
      const { name, declaration, signatures } = component;
      for (const { parameters } of signatures) {
        if (parameters[0]) checkProps(checker.getTypeOfSymbolAtLocation(parameters[0], declaration), name, declaration);
      }
      checkContract(component, source, componentNodes, reportError);

      const propsName = `${name}Props`;
      const hidden = source.statements.find(
        (node) =>
          (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) &&
          node.name.text === propsName &&
          !propTypes.some((exported) => exported.name === propsName)
      );
      if (hidden) {
        warnings.push({
          ...locate(hidden),
          rule: 'MISSING_TYPE_EXPORT',
          value: propsName,
          message: `${propsName} should be exported for external use.`,
        });
      }
    }

    checkClientDirective(source);
    if (file.endsWith('.tsx')) checkInlineValues(source, reportError);
  }
  return { errors, warnings };
}
