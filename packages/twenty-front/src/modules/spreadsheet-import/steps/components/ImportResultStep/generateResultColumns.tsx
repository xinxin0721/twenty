// @ts-expect-error // Todo: remove usage of react-data-grid
import { type Column } from 'react-data-grid';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui-deprecated/theme-constants';
import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type SpreadsheetImportRowResult } from '@/spreadsheet-import/types/SpreadsheetImportResult';

const StyledStatusCell = styled.div<{ status: string }>`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledStatusDot = styled.div<{ status: string }>`
  background-color: ${({ status }) => {
    switch (status) {
      case 'created':
        return themeCssVariables.color.green4;
      case 'failed':
        return themeCssVariables.color.red4;
      case 'skipped':
        return themeCssVariables.color.gray4;
      default:
        return themeCssVariables.color.gray4;
    }
  }};
  border-radius: 50%;
  height: 8px;
  width: 8px;
`;

const StyledStatusText = styled.span`
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledErrorCell = styled.div`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[0]};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledErrorItem = styled.div`
  color: ${themeCssVariables.color.red4};
  font-size: ${themeCssVariables.font.size.sm};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
`;

const StyledFieldValue = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type ImportResultRow = SpreadsheetImportRowResult & {
  fieldValues: Record<string, string>;
};

export const generateResultColumns = (
  fieldLabels: { key: string; label: string }[],
): Column<ImportResultRow>[] => [
  {
    key: 'rowIndex',
    name: t`Row`,
    width: 70,
    minWidth: 70,
    maxWidth: 70,
    resizable: false,
    formatter: ({ row }: { row: ImportResultRow }) => (
      <StyledFieldValue>{row.rowIndex + 1}</StyledFieldValue>
    ),
  },
  {
    key: 'status',
    name: t`Status`,
    width: 120,
    minWidth: 120,
    maxWidth: 120,
    resizable: false,
    formatter: ({ row }: { row: ImportResultRow }) => {
      const statusLabel =
        row.status === 'created'
          ? t`Created`
          : row.status === 'failed'
            ? t`Failed`
            : t`Skipped`;

      return (
        <StyledStatusCell status={row.status}>
          <StyledStatusDot status={row.status} />
          <StyledStatusText>{statusLabel}</StyledStatusText>
        </StyledStatusCell>
      );
    },
  },
  ...fieldLabels.map(
    (field): Column<ImportResultRow> => ({
      key: `field_${field.key}`,
      name: field.label,
      minWidth: 150,
      resizable: true,
      formatter: ({ row }: { row: ImportResultRow }) => {
        const value = row.fieldValues[field.key];

        return (
          <StyledFieldValue>
            {isDefined(value) ? String(value) : ''}
          </StyledFieldValue>
        );
      },
    }),
  ),
  {
    key: 'errors',
    name: t`Error Details`,
    minWidth: 250,
    resizable: true,
    formatter: ({ row }: { row: ImportResultRow }) => {
      if (row.status !== 'failed' || row.errors.length === 0) {
        return null;
      }

      return (
        <StyledErrorCell>
          {row.errors.map((error, index) => (
            <StyledErrorItem key={index}>
              {error.field !== 'unknown' ? `${error.field}: ` : ''}
              {error.message}
            </StyledErrorItem>
          ))}
        </StyledErrorCell>
      );
    },
  },
];
