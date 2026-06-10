import { type SpreadsheetImportBatchResult } from '@/spreadsheet-import/types/SpreadsheetImportBatchResult';
import {
  type SpreadsheetImportFailedRow,
  type SpreadsheetImportFinalResult,
} from '@/spreadsheet-import/types/SpreadsheetImportFinalResult';
import { type ImportedStructuredRow } from '@/spreadsheet-import/types/SpreadsheetImportImportedStructuredRow';
import { type ImportedStructuredRowMetadata } from '@/spreadsheet-import/steps/components/ValidationStep/types';
import { isDefined } from 'twenty-shared/utils';

type BuildImportFinalResultArgs = {
  batchResults: SpreadsheetImportBatchResult[];
  allStructuredRows: (ImportedStructuredRow & ImportedStructuredRowMetadata)[];
  batchSize: number;
};

export const buildImportFinalResult = ({
  batchResults,
  allStructuredRows,
  batchSize,
}: BuildImportFinalResultArgs): SpreadsheetImportFinalResult => {
  let successCount = 0;
  let failedCount = 0;
  let skippedCount = 0;
  const failedRows: SpreadsheetImportFailedRow[] = [];

  let validIndex = 0;

  for (const row of allStructuredRows) {
    const hasError = hasRowLevelError(row);

    if (hasError) {
      skippedCount++;
      continue;
    }

    const batchIndex = Math.floor(validIndex / batchSize);
    const batchResult = batchResults[batchIndex];

    if (!batchResult || batchResult.status === 'error') {
      failedCount++;
      failedRows.push({
        row,
        errorMessage: batchResult?.errorMessage ?? 'Unknown error',
      });
    } else {
      successCount++;
    }

    validIndex++;
  }

  return {
    totalCount: allStructuredRows.length,
    successCount,
    failedCount,
    skippedCount,
    failedRows,
  };
};

const hasRowLevelError = (
  row: ImportedStructuredRow & ImportedStructuredRowMetadata,
): boolean => {
  if (!isDefined(row.__errors)) {
    return false;
  }

  return Object.values(row.__errors).some((err) => err.level === 'error');
};
