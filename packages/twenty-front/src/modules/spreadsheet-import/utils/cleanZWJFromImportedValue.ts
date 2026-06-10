import { CSV_INJECTION_PREVENTION_ZWJ } from '@/spreadsheet-import/constants/CsvInjectionPreventionZwj';

// Strips all leading CSV injection prevention ZWJ characters from an imported value.
// This reverses the ZWJ prefix added by sanitizeValueForCSVExport during export.
// Only leading ZWJ characters are removed to preserve legitimate ZWJ sequences
// elsewhere in the string (e.g. emoji ZWJ sequences like family emoji).
export const cleanZWJFromImportedValue = (value: string): string => {
  if (typeof value !== 'string') return value;

  let startIndex = 0;

  while (
    startIndex < value.length &&
    value[startIndex] === CSV_INJECTION_PREVENTION_ZWJ
  ) {
    startIndex++;
  }

  return startIndex > 0 ? value.substring(startIndex) : value;
};
