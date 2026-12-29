/** Values that an id cannot hold as they are, or that a careless encoding would mix up. */
export const VALUES = [
  'a b',
  'a%20b',
  'a-b',
  'a_b',
  'a+b',
  'a\tb',
  'a',
  'A',
  '\u00e9',
  'e\u0301',
  '',
  '%',
  'tab-a',
  'panel-a',
];
