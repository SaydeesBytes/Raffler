/**
 * Security test specification for Raffler Firestore rules.
 * Mirrors the 12 adversarial cases in security_spec.md.
 * Run against the Firebase Local Emulator Suite when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Identity spoofing on campaign create', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow field injection on entry create', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-awarded winner on public entry', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Spoofed social channel by unauthenticated user', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Entry to paused or completed campaign', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'PII harvest via blanket entry list', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'PII single-document snooping', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID poisoning with oversized/invalid ID', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value poisoning on campaign update', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Owner reassignment attack', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unverified admin email spoof', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client timestamp forgery', expect: 'PERMISSION_DENIED' },
] as const;
