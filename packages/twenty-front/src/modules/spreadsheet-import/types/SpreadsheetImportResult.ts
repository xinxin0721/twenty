export type SpreadsheetImportRowStatus = 'created' | 'failed' | 'skipped';

export type SpreadsheetImportRowError = {
  field: string;
  message: string;
};

export type SpreadsheetImportRowResult = {
  rowIndex: number;
  status: SpreadsheetImportRowStatus;
  errors: SpreadsheetImportRowError[];
  rowData: Record<string, any>;
};

export type SpreadsheetImportResult = {
  rows: SpreadsheetImportRowResult[];
  counts: {
    created: number;
    failed: number;
    skipped: number;
  };
};
