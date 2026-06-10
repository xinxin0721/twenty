import { type SpreadsheetImportRowError } from '@/spreadsheet-import/types/SpreadsheetImportResult';
import { CombinedGraphQLErrors } from '@apollo/client/errors';

const extractFieldFromPath = (path: readonly (string | number)[] | undefined): string => {
  if (!path || path.length === 0) return 'unknown';

  // GraphQL path like ["createPeople", 0, "email", "primaryEmail"]
  // Skip the mutation name and index, take the field path
  const fieldParts = path.filter((segment) => typeof segment === 'string');

  if (fieldParts.length <= 1) return fieldParts[0] ?? 'unknown';

  return fieldParts.slice(1).join('.');
};

export const extractErrorMessage = (error: unknown): SpreadsheetImportRowError[] => {
  if (CombinedGraphQLErrors.is(error)) {
    if (error.errors.length === 0) {
      return [{ field: 'unknown', message: error.message }];
    }

    return error.errors.map((graphqlError) => ({
      field: extractFieldFromPath(graphqlError.path),
      message: graphqlError.message,
    }));
  }

  if (error instanceof Error) {
    return [{ field: 'unknown', message: error.message }];
  }

  return [{ field: 'unknown', message: 'Unknown error' }];
};
