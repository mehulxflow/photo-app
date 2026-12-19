export interface PresetAccountMeta {
  email: string;
  displayName: string;
  photoURL?: string;
  colorHex: string;
}

export const PRESET_GMAIL_ENTRIES: ReadonlyArray<{
  email: string;
  displayName: string;
}> = [
  { email: 'mehulvibes1@gmail.com', displayName: 'Mehul Kumar' },
  { email: 'mehulmeraj5@gmail.com', displayName: 'Mehul Meraj' },
  { email: 'mehulunfiltered@gmail.com', displayName: 'mehulunfiltered' },
  { email: 'djmehul37@gmail.com', displayName: 'Mehul Kumar' },
  { email: 'kumarmehul2025@gmail.com', displayName: 'Mehul Kumar' },
  { email: 'backuilter@gmail.com', displayName: 'Backup' },
  { email: 'ranjeetakumari3369@gmail.com', displayName: 'Ranjeeta Kumari' },
  { email: 'mehul.secure@gmail.com', displayName: 'Mehul Kumar' },
  { email: 'p55855257@gmail.com', displayName: 'Prince Kumar' },
  { email: 'rajvastrlaya98011@gmail.com', displayName: 'rajvastrlaya98011' },
  { email: 'mehulxflow@gmail.com', displayName: 'Mehul' },
];

export function mergePresetAccountsMeta(
  existing: PresetAccountMeta[],
  getColor: (index: number) => string
): PresetAccountMeta[] {
  const seen = new Set(existing.map((a) => a.email.toLowerCase()));
  const merged = [...existing];
  for (const preset of PRESET_GMAIL_ENTRIES) {
    const key = preset.email.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push({
        email: preset.email,
        displayName: preset.displayName,
        colorHex: getColor(merged.length),
      });
    }
  }
  return merged;
}
