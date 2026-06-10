import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useSpreadsheetImportInternal } from '@/spreadsheet-import/hooks/useSpreadsheetImportInternal';
import { SpreadsheetImportTable } from '@/spreadsheet-import/components/SpreadsheetImportTable';
import { StepNavigationButton } from '@/spreadsheet-import/components/StepNavigationButton';
import { type SpreadsheetImportStep } from '@/spreadsheet-import/steps/types/SpreadsheetImportStep';
import { SpreadsheetImportStepType } from '@/spreadsheet-import/steps/types/SpreadsheetImportStepType';
import { type SpreadsheetImportResult } from '@/spreadsheet-import/types/SpreadsheetImportResult';
import { type SpreadsheetColumns } from '@/spreadsheet-import/types/SpreadsheetColumns';
import { generateResultColumns } from './generateResultColumns';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui-deprecated/theme-constants';
import { Trans } from '@lingui/react/macro';
import { t } from '@lingui/core/macro';
import { Button } from 'twenty-ui-deprecated/input';
import { IconRefresh } from 'twenty-ui-deprecated/display';
import { ModalContent } from 'twenty-ui-deprecated/layout';
import { isDefined } from 'twenty-shared/utils';

const StyledContentWrapper = styled.div`
  display: flex;
  flex: 1 1 0%;
  flex-direction: column;
  position: relative;
`;

const StyledSummary = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[6]};
  margin-bottom: ${themeCssVariables.spacing[4]};
  padding: 0 ${themeCssVariables.spacing[4]};
`;

const StyledSummaryItem = styled.div<{ variant?: 'success' | 'error' | 'neutral' }>`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledSummaryDot = styled.div<{ variant: 'success' | 'error' | 'neutral' }>`
  background-color: ${({ variant }) => {
    switch (variant) {
      case 'success':
        return themeCssVariables.color.green4;
      case 'error':
        return themeCssVariables.color.red4;
      case 'neutral':
      default:
        return themeCssVariables.color.gray4;
    }
  }};
  border-radius: 50%;
  height: 10px;
  width: 10px;
`;

const StyledSummaryLabel = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
`;

const StyledSummaryCount = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

const StyledToolbar = styled.div`
  align-items: center;
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  margin-bottom: ${themeCssVariables.spacing[2]};
  padding: 0 ${themeCssVariables.spacing[4]};
`;

const StyledFilterGroup = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledFilterButton = styled.button<{ isActive: boolean }>`
  background: ${({ isActive }) =>
    isActive ? themeCssVariables.background.secondary : 'transparent'};
  border: 1px solid
    ${({ isActive }) =>
      isActive
        ? themeCssVariables.border.color.medium
        : themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};

  &:hover {
    background: ${themeCssVariables.background.secondary};
  }
`;

const StyledScrollContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  height: 0px;
  overflow: auto;
  width: 100%;
`;

const StyledNoRowsContainer = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  justify-content: center;
  margin-top: ${themeCssVariables.spacing[8]};
`;

const StyledActionGroup = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type FilterType = 'all' | 'created' | 'failed' | 'skipped';

type ImportResultStepProps = {
  result: SpreadsheetImportResult;
  importedColumns: SpreadsheetColumns;
  setCurrentStepState: Dispatch<SetStateAction<SpreadsheetImportStep>>;
};

type ResultRowWithFieldValues = {
  rowIndex: number;
  status: 'created' | 'failed' | 'skipped';
  errors: { field: string; message: string }[];
  rowData: Record<string, any>;
  fieldValues: Record<string, string>;
};

export const ImportResultStep = ({
  result,
  importedColumns,
  setCurrentStepState,
}: ImportResultStepProps) => {
  const { spreadsheetImportFields, onClose } = useSpreadsheetImportInternal();
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedRows, setSelectedRows] = useState<
    ReadonlySet<number | string>
  >(new Set());

  const fieldLabels = useMemo(
    () =>
      spreadsheetImportFields.map((field) => ({
        key: field.key,
        label: field.label,
      })),
    [spreadsheetImportFields],
  );

  const rowsWithFieldValues = useMemo((): ResultRowWithFieldValues[] => {
    return result.rows.map((row) => {
      const fieldValues: Record<string, string> = {};
      for (const field of spreadsheetImportFields) {
        const value = row.rowData[field.key];
        if (isDefined(value)) {
          if (typeof value === 'object') {
            // For composite fields, show a summary
            fieldValues[field.key] = JSON.stringify(value);
          } else {
            fieldValues[field.key] = String(value);
          }
        }
      }

      return {
        ...row,
        fieldValues,
      };
    });
  }, [result.rows, spreadsheetImportFields]);

  const filteredRows = useMemo(() => {
    if (filter === 'all') return rowsWithFieldValues;

    return rowsWithFieldValues.filter((row) => row.status === filter);
  }, [rowsWithFieldValues, filter]);

  const columns = useMemo(
    () => generateResultColumns(fieldLabels),
    [fieldLabels],
  );

  const rowKeyGetter = useCallback(
    (row: ResultRowWithFieldValues) => row.rowIndex,
    [],
  );

  const handleRetryFailedRows = useCallback(() => {
    const failedRows = result.rows.filter((row) => row.status === 'failed');

    // Convert failed row data back to the format ValidationStep expects
    const retryData = failedRows.map((row, index) => ({
      ...row.rowData,
      __index: String(index),
      __errors: null,
    }));

    setCurrentStepState({
      type: SpreadsheetImportStepType.validateData,
      data: retryData,
      importedColumns,
    });
  }, [result.rows, importedColumns, setCurrentStepState]);

  const handleDone = useCallback(() => {
    onClose();
  }, [onClose]);

  const filterButtons: { key: FilterType; label: string; count: number }[] = [
    { key: 'all', label: t`All`, count: result.rows.length },
    { key: 'created', label: t`Created`, count: result.counts.created },
    { key: 'failed', label: t`Failed`, count: result.counts.failed },
    { key: 'skipped', label: t`Skipped`, count: result.counts.skipped },
  ];

  return (
    <>
      <ModalContent noPadding>
        <StyledContentWrapper>
          <StyledSummary>
            <StyledSummaryItem variant="success">
              <StyledSummaryDot variant="success" />
              <StyledSummaryLabel>
                <Trans>Created</Trans>
              </StyledSummaryLabel>
              <StyledSummaryCount>{result.counts.created}</StyledSummaryCount>
            </StyledSummaryItem>
            <StyledSummaryItem variant="error">
              <StyledSummaryDot variant="error" />
              <StyledSummaryLabel>
                <Trans>Failed</Trans>
              </StyledSummaryLabel>
              <StyledSummaryCount>{result.counts.failed}</StyledSummaryCount>
            </StyledSummaryItem>
            <StyledSummaryItem variant="neutral">
              <StyledSummaryDot variant="neutral" />
              <StyledSummaryLabel>
                <Trans>Skipped</Trans>
              </StyledSummaryLabel>
              <StyledSummaryCount>{result.counts.skipped}</StyledSummaryCount>
            </StyledSummaryItem>
          </StyledSummary>

          <StyledToolbar>
            <StyledFilterGroup>
              {filterButtons.map((button) => (
                <StyledFilterButton
                  key={button.key}
                  isActive={filter === button.key}
                  onClick={() => setFilter(button.key)}
                >
                  {button.label} ({button.count})
                </StyledFilterButton>
              ))}
            </StyledFilterGroup>
            <StyledActionGroup>
              {result.counts.failed > 0 && (
                <Button
                  Icon={IconRefresh}
                  title={t`Retry Failed Rows`}
                  accent="default"
                  onClick={handleRetryFailedRows}
                />
              )}
            </StyledActionGroup>
          </StyledToolbar>

          {filteredRows.length === 0 ? (
            <StyledNoRowsContainer>
              <Trans>No rows to display</Trans>
            </StyledNoRowsContainer>
          ) : (
            <StyledScrollContainer>
              <SpreadsheetImportTable
                headerRowHeight={32}
                rowKeyGetter={rowKeyGetter}
                rows={filteredRows}
                columns={columns}
                selectedRows={selectedRows}
                onSelectedRowsChange={
                  setSelectedRows as any // TODO: replace 'any'
                }
                components={{
                  noRowsFallback: (
                    <StyledNoRowsContainer>
                      <Trans>No data found</Trans>
                    </StyledNoRowsContainer>
                  ),
                }}
              />
            </StyledScrollContainer>
          )}
        </StyledContentWrapper>
      </ModalContent>
      <StepNavigationButton
        onContinue={handleDone}
        continueTitle={t`Done`}
      />
    </>
  );
};
