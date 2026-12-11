// Keep the public IDs while separating results obtained with different answer criteria.
const revised = new Set([
  'B2-002', 'B2-010', 'B3-006', 'B4-012',
  'B6-003', 'B6-004', 'B6-008', 'B6-009', 'B6-010', 'B6-012', 'B6-016',
  'E2-P3-057', 'E2-P3-075', 'E2-P4-041', 'E2-P4-042',
  'E2-X3-002', 'E2-X3-006', 'E2-X3-015', 'E2-X3-017', 'E2-X3-018', 'E2-X3-019',
  'E2-X4-005', 'E2-X4-011', 'E2-X4-012', 'E2-X4-013', 'E2-X4-015', 'E2-X4-017',
]);

export const assessmentRevision = id => revised.has(id) ? 2 : 1;

export function assessmentKey(id, revision = assessmentRevision(id)) {
  return revision === 1 ? id : `${id}-v${revision}`;
}
