// Dirty Dozen payload assertions documenting expected PERMISSION_DENIED outcomes
export const DIRTY_DOZEN_CASES = [
  { name: 'unauthenticated-student-get', path: 'students/uidA', expected: 'PERMISSION_DENIED' },
  { name: 'cross-user-pii-get', path: 'students/uidA', actor: 'uidB', expected: 'PERMISSION_DENIED' },
  { name: 'students-collection-list', path: 'students', actor: 'uidA', expected: 'PERMISSION_DENIED' },
  { name: 'spoofed-uid-on-create', path: 'students/uidA', actor: 'uidA', payload: { uid: 'uidB' }, expected: 'PERMISSION_DENIED' },
  { name: 'shadow-field-isAdmin', path: 'students/uidA', actor: 'uidA', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'oversized-name-poisoning', path: 'students/uidA', actor: 'uidA', payload: { name: 'x'.repeat(500) }, expected: 'PERMISSION_DENIED' },
  { name: 'immutable-uid-mutation', path: 'students/uidA', actor: 'uidA', payload: { uid: 'uidB' }, expected: 'PERMISSION_DENIED' },
  { name: 'unbounded-seenQuestionIds', path: 'students/uidA', actor: 'uidA', payload: { seenCount: 301 }, expected: 'PERMISSION_DENIED' },
  { name: 'spoofed-attempt-studentId', path: 'attempts/att1', actor: 'uidA', payload: { studentId: 'uidB' }, expected: 'PERMISSION_DENIED' },
  { name: 'invalid-section-and-score', path: 'attempts/att1', actor: 'uidA', payload: { section: 'astronomy', score: 999 }, expected: 'PERMISSION_DENIED' },
  { name: 'attempt-score-tampering', path: 'attempts/att1', actor: 'uidA', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'invalid-path-id-characters', path: 'students/bad..id', actor: 'uidA', expected: 'PERMISSION_DENIED' },
];
