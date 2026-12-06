// Assertion helper that puts the list of problems INTO the failure message, so that a failure in a JSON report
// names every page and detail instead of "expected [ ...(336) ] to deeply equal []".
import { expect } from 'vitest';

export function expectNone(problems, label = 'problem') {
  const list = [...problems];
  const shown = list.slice(0, 60).join('\n');
  const more = list.length > 60 ? `\n... and ${list.length - 60} more` : '';
  expect(list, `${list.length} ${label}${list.length === 1 ? '' : 's'}:\n${shown}${more}`).toEqual([]);
}
