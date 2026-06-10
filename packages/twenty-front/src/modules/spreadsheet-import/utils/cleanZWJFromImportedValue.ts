import { CSV_DANGEROUS_CHARACTERS } from '@/spreadsheet-import/constants/CsvDangerousCharacters';
import { CSV_INJECTION_PREVENTION_ZWJ } from '@/spreadsheet-import/constants/CsvInjectionPreventionZwj';

export const cleanZWJFromImportedValue = (value: string): string => {
  if (typeof value !== 'string') return value;

  // Only remove ZWJ that was added as CSV injection protection
  // (ZWJ immediately followed by a dangerous character like =, +, -, @, \t, \r)
  // Preserve user-original ZWJ characters (e.g. emoji ZWJ sequences)
  if (
    value.startsWith(CSV_INJECTION_PREVENTION_ZWJ) &&
    value.length > 1 &&
    CSV_DANGEROUS_CHARACTERS.test(value.substring(1))
  ) {
    return value.substring(1);
  }

  return value;
};
