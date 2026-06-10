import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { StepNavigationButton } from '@/spreadsheet-import/components/StepNavigationButton';
import { useShowStepBar } from '@/spreadsheet-import/hooks/useShowStepBar';
import { useSpreadsheetImportInternal } from '@/spreadsheet-import/hooks/useSpreadsheetImportInternal';
import { type SpreadsheetImportStep } from '@/spreadsheet-import/steps/types/SpreadsheetImportStep';
import { SpreadsheetImportStepType } from '@/spreadsheet-import/steps/types/SpreadsheetImportStepType';
import { type SpreadsheetImportFinalResult } from '@/spreadsheet-import/types/SpreadsheetImportFinalResult';
import { type SpreadsheetColumns } from '@/spreadsheet-import/types/SpreadsheetColumns';
import { styled } from '@linaria/react';
import { Trans } from '@lingui/react/macro';
import { t } from '@lingui/core/macro';
import { type Dispatch, type SetStateAction, useMemo } from 'react';
import { ModalContent } from 'twenty-ui-deprecated/layout';
import { themeCssVariables } from 'twenty-ui-deprecated/theme-constants';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1 1 0%;
  gap: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[4]};
  overflow: hidden;
`;

const StyledSummaryRow = styled.div`
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledSummaryCard = styled.div<{ color: string }>`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledSummaryCount = styled.span<{ color: string }>`
  color: ${({ color }) => color};
  font-size: ${themeCssVariables.font.size.xl};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

const StyledSummaryLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledTableContainer = styled.div`
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  flex: 1;
  overflow-y: auto;
`;

const StyledTable = styled.table`
  border-collapse: collapse;
  width: 100%;
`;

const StyledTh = styled.th`
  background-color: ${themeCssVariables.background.secondary};
  border-bottom: 1px solid ${themeCssVariables.border.color.medium};
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  position: sticky;
  text-align: left;
  top: 0;
`;

const StyledTd = styled.td`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.sm};
  max-width: 300px;
  overflow: hidden;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledErrorTd = styled(StyledTd)`
  color: ${themeCssVariables.font.color.danger};
`;

const StyledTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

type ImportResultStepProps = {
  result: SpreadsheetImportFinalResult;
  importedColumns: SpreadsheetColumns;
  file: File;
  setCurrentStepState: Dispatch<SetStateAction<SpreadsheetImportStep>>;
};

export const ImportResultStep = ({
  result,
  importedColumns,
  file,
  setCurrentStepState,
}: ImportResultStepProps) => {
  const { onClose } = useSpreadsheetImportInternal();
  const showStepBar = useShowStepBar();
  const { formatNumber } = useNumberFormat();

  const handleRetryFailedRows = () => {
    const failedRowData = result.failedRows.map((failedRow) => failedRow.row);

    showStepBar();
    setCurrentStepState({
      type: SpreadsheetImportStepType.validateData,
      data: failedRowData,
      importedColumns,
    });
  };

  const dataPreviewFields = useMemo(
    () =>
      importedColumns
        .filter(
          (col): col is Extract<typeof col, { value: string }> =>
            'value' in col,
        )
        .slice(0, 3)
        .map((col) => col.value),
    [importedColumns],
  );

  return (
    <>
      <ModalContent noPadding>
        <StyledContainer>
          <StyledTitle>
            <Trans>Import Complete</Trans>
          </StyledTitle>
          <StyledSummaryRow>
            <StyledSummaryCard color="green">
              <StyledSummaryCount color={themeCssVariables.color.green}>
                {formatNumber(result.successCount)}
              </StyledSummaryCount>
              <StyledSummaryLabel>
                <Trans>Succeeded</Trans>
              </StyledSummaryLabel>
            </StyledSummaryCard>
            <StyledSummaryCard color="red">
              <StyledSummaryCount color={themeCssVariables.color.red}>
                {formatNumber(result.failedCount)}
              </StyledSummaryCount>
              <StyledSummaryLabel>
                <Trans>Failed</Trans>
              </StyledSummaryLabel>
            </StyledSummaryCard>
            {result.skippedCount > 0 && (
              <StyledSummaryCard color="gray">
                <StyledSummaryCount
                  color={themeCssVariables.font.color.tertiary}
                >
                  {formatNumber(result.skippedCount)}
                </StyledSummaryCount>
                <StyledSummaryLabel>
                  <Trans>Skipped</Trans>
                </StyledSummaryLabel>
              </StyledSummaryCard>
            )}
          </StyledSummaryRow>
          {result.failedRows.length > 0 && (
            <StyledTableContainer>
              <StyledTable>
                <thead>
                  <tr>
                    <StyledTh>
                      <Trans>Row</Trans>
                    </StyledTh>
                    <StyledTh>
                      <Trans>Data</Trans>
                    </StyledTh>
                    <StyledTh>
                      <Trans>Error</Trans>
                    </StyledTh>
                  </tr>
                </thead>
                <tbody>
                  {result.failedRows.map((failedRow) => (
                    <tr key={failedRow.row.__index}>
                      <StyledTd>{failedRow.row.__index}</StyledTd>
                      <StyledTd>
                        {dataPreviewFields
                          .map((field) =>
                            field
                              ? String(
                                  (failedRow.row as Record<string, unknown>)[
                                    field
                                  ] ?? '',
                                )
                              : '',
                          )
                          .filter(Boolean)
                          .join(', ')}
                      </StyledTd>
                      <StyledErrorTd>{failedRow.errorMessage}</StyledErrorTd>
                    </tr>
                  ))}
                </tbody>
              </StyledTable>
            </StyledTableContainer>
          )}
        </StyledContainer>
      </ModalContent>
      <StepNavigationButton
        onContinue={
          result.failedCount > 0 ? handleRetryFailedRows : undefined
        }
        continueTitle={t`Retry Failed Rows`}
        onBack={onClose}
        backTitle={t`Close`}
      />
    </>
  );
};
