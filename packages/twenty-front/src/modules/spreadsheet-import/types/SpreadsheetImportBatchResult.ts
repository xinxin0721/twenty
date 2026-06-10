export type SpreadsheetImportBatchResult = {
  batchIndex: number;
  status: 'success' | 'error';
  recordCount: number;
  errorMessage?: string;
};
