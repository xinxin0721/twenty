import { type ImportedStructuredRow } from '@/spreadsheet-import/types/SpreadsheetImportImportedStructuredRow';
import { type ImportedStructuredRowMetadata } from '@/spreadsheet-import/steps/components/ValidationStep/types';

export type SpreadsheetImportRowResultStatus = 'success' | 'failed' | 'skipped';

export type SpreadsheetImportFailedRow = {
  row: ImportedStructuredRow & ImportedStructuredRowMetadata;
  errorMessage: string;
};

export type SpreadsheetImportFinalResult = {
  totalCount: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  failedRows: SpreadsheetImportFailedRow[];
};
