import { execFileSync } from 'node:child_process';
import process from 'node:process';
import ts from 'typescript';

const DIRECTIVE = 'use client';
const HANDLER = /^on[A-Z]/;

/** What React exports to a server component. Everything else of its API needs the client. */
const readServerExports = () =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--conditions=react-server',
        '--print',
        "JSON.stringify(Object.fromEntries(['react', 'react-dom'].map((name) => [name, Object.keys(require(name))])))",
      ],
      { cwd: import.meta.dirname, encoding: 'utf8' }
    )
  );

/** The directive, if it comes before any other statement: elsewhere it is only a string. */
export function findDirective(source) {
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) return undefined;
    if (statement.expression.text === DIRECTIVE) return statement;
  }
  return undefined;
}

/** The names that a file imports from React for the client: `useState`, or `React` for a namespace. */
function readReactImports(source, serverExports) {
  const clientNames = new Map();
  const namespaces = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause || statement.importClause.isTypeOnly) continue;
    const available = serverExports[statement.moduleSpecifier.text];
    if (!available) continue;
    const { name, namedBindings } = statement.importClause;
    if (name) namespaces.set(name.text, available);
    if (!namedBindings) continue;
    if (ts.isNamespaceImport(namedBindings)) namespaces.set(namedBindings.name.text, available);
    else {
      for (const element of namedBindings.elements) {
        const imported = (element.propertyName ?? element.name).text;
        if (!element.isTypeOnly && !available.includes(imported)) clientNames.set(element.name.text, imported);
      }
    }
  }
  return { clientNames, namespaces };
}

/**
 * Checks that a module has `'use client'` when it needs the client, and only then.
 *
 * It needs the client when it uses a React API that does not exist on the server, calls a hook that
 * does, provides a context, or creates an event handler. A handler received from the caller does not
 * count: a server component cannot pass one.
 */
export function createClientDirectiveCheck(checker, report) {
  const serverExports = readServerExports();
  const needs = new Map();

  const resolveDeclaration = (identifier) => {
    const symbol = checker.getSymbolAtLocation(identifier);
    const target = symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    return target?.valueDeclaration;
  };

  /** False for `undefined` and for a value that comes from a parameter, such as a prop. */
  const isOwnValue = (expression) => {
    const value = ts.skipOuterExpressions(expression);
    if (!ts.isIdentifier(value)) return true;
    if (value.text === 'undefined') return false;
    let declaration = resolveDeclaration(value);
    while (declaration && (ts.isBindingElement(declaration) || ts.isObjectBindingPattern(declaration))) {
      declaration = declaration.parent;
    }
    return !(declaration && ts.isParameter(declaration));
  };

  /** The first thing in a file that needs the client: its node and its name. */
  const findNeed = (source) => {
    if (needs.has(source)) return needs.get(source);
    needs.set(source, undefined); // For hooks that import each other
    const { clientNames, namespaces } = readReactImports(source, serverExports);

    const visit = (node) => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return undefined;

      if (ts.isIdentifier(node) && clientNames.has(node.text)) return { node, name: clientNames.get(node.text) };
      if (ts.isPropertyAccessExpression(node)) {
        const { expression, name } = node;
        const available = ts.isIdentifier(expression) && namespaces.get(expression.text);
        if (available ? !available.includes(name.text) : name.text === 'Provider') return { node, name: name.text };
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^use[A-Z]/.test(node.expression.text)) {
        const hookSource = resolveDeclaration(node.expression)?.getSourceFile();
        if (hookSource && hookSource !== source && !hookSource.isDeclarationFile && findNeed(hookSource)) {
          return { node, name: node.expression.text };
        }
      }
      if (ts.isJsxAttribute(node) && HANDLER.test(node.name.getText())) {
        const expression = node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression;
        if (expression && isOwnValue(expression)) return { node, name: node.name.getText() };
      }
      if (ts.isPropertyAssignment(node) && HANDLER.test(node.name.getText()) && isOwnValue(node.initializer)) {
        return { node, name: node.name.getText() };
      }
      return ts.forEachChild(node, visit);
    };

    needs.set(source, visit(source));
    return needs.get(source);
  };

  const locate = (source, node) => ({
    file: source.fileName,
    line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
  });

  return function checkClientDirective(source) {
    const directive = findDirective(source);
    const need = findNeed(source);
    if (need && !directive) {
      report({
        ...locate(source, need.node),
        rule: 'MISSING_CLIENT_DIRECTIVE',
        value: need.name,
        message: `${need.name} needs the client: add '${DIRECTIVE}' as the first statement of the file.`,
      });
    }
    if (directive && !need) {
      report({
        ...locate(source, directive),
        rule: 'UNNEEDED_CLIENT_DIRECTIVE',
        value: DIRECTIVE,
        message: `Nothing here needs the client. Remove '${DIRECTIVE}', which stops the use of this file on the server.`,
      });
    }
  };
}
