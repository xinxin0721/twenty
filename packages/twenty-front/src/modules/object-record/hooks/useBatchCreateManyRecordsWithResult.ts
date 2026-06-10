import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import {
  useCreateManyRecords,
  type useCreateManyRecordsProps,
} from '@/object-record/hooks/useCreateManyRecords';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { extractErrorMessage } from '@/spreadsheet-import/utils/extractErrorMessage';
import { type SpreadsheetImportResult } from '@/spreadsheet-import/types/SpreadsheetImportResult';
import { useSnackBar } from '@/ui/feedback/snack-bar-manager/hooks/useSnackBar';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { t } from '@lingui/core/macro';

export const useBatchCreateManyRecordsWithResult = <
  CreatedObjectRecord extends ObjectRecord = ObjectRecord,
>({
  objectNameSingular,
  recordGqlFields,
  shouldMatchRootQueryFilter,
  skipPostOptimisticEffect = false,
  mutationBatchSize,
  setBatchedRecordsCount,
  abortController,
}: useCreateManyRecordsProps & {
  mutationBatchSize: number;
  setBatchedRecordsCount?: (count: number) => void;
  abortController?: AbortController;
}) => {
  const { createManyRecords } = useCreateManyRecords({
    objectNameSingular,
    recordGqlFields,
    skipPostOptimisticEffect: skipPostOptimisticEffect,
    shouldMatchRootQueryFilter,
    shouldRefetchAggregateQueries: false,
  });

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { refetchAggregateQueries } = useRefetchAggregateQueries();

  const { enqueueWarningSnackBar } = useSnackBar();
  const { formatNumber } = useNumberFormat();

  const batchCreateManyRecordsWithResult = async ({
    recordsToCreate,
    upsert,
    skippedRows = [],
  }: {
    recordsToCreate: Partial<CreatedObjectRecord>[];
    upsert?: boolean;
    skippedRows?: { rowIndex: number; rowData: Record<string, any> }[];
  }): Promise<SpreadsheetImportResult> => {
    const numberOfBatches = Math.ceil(
      recordsToCreate.length / mutationBatchSize,
    );

    setBatchedRecordsCount?.(0);

    const rows: SpreadsheetImportResult['rows'] = [];
    let createdCount = 0;
    let isAborted = false;

    // Add skipped rows first
    for (const skipped of skippedRows) {
      rows.push({
        rowIndex: skipped.rowIndex,
        status: 'skipped',
        errors: [],
        rowData: skipped.rowData,
      });
    }

    try {
      for (let batchIndex = 0; batchIndex < numberOfBatches; batchIndex++) {
        const batchStartIndex = batchIndex * mutationBatchSize;
        const batchedRecordsToCreate = recordsToCreate.slice(
          batchStartIndex,
          (batchIndex + 1) * mutationBatchSize,
        );

        if (isAborted) {
          // Mark remaining records as skipped
          for (let i = 0; i < batchedRecordsToCreate.length; i++) {
            rows.push({
              rowIndex: batchStartIndex + i,
              status: 'skipped',
              errors: [],
              rowData: batchedRecordsToCreate[i] as Record<string, any>,
            });
          }
          continue;
        }

        try {
          await createManyRecords({
            recordsToCreate: batchedRecordsToCreate,
            upsert,
            abortController,
          });

          // Batch succeeded: mark all rows as created
          for (let i = 0; i < batchedRecordsToCreate.length; i++) {
            rows.push({
              rowIndex: batchStartIndex + i,
              status: 'created',
              errors: [],
              rowData: batchedRecordsToCreate[i] as Record<string, any>,
            });
          }

          createdCount += batchedRecordsToCreate.length;
          setBatchedRecordsCount?.(createdCount);
        } catch (error) {
          if (
            CombinedGraphQLErrors.is(error) &&
            error.message.includes('aborted')
          ) {
            isAborted = true;
            // Mark remaining records in this batch as skipped
            for (let i = 0; i < batchedRecordsToCreate.length; i++) {
              rows.push({
                rowIndex: batchStartIndex + i,
                status: 'skipped',
                errors: [],
                rowData: batchedRecordsToCreate[i] as Record<string, any>,
              });
            }
            continue;
          }

          // Batch failed: retry each record individually
          for (let i = 0; i < batchedRecordsToCreate.length; i++) {
            const record = batchedRecordsToCreate[i];
            const rowIndex = batchStartIndex + i;

            try {
              await createManyRecords({
                recordsToCreate: [record],
                upsert,
                abortController,
              });

              rows.push({
                rowIndex,
                status: 'created',
                errors: [],
                rowData: record as Record<string, any>,
              });
              createdCount++;
            } catch (singleError) {
              const errors = extractErrorMessage(singleError);
              rows.push({
                rowIndex,
                status: 'failed',
                errors,
                rowData: record as Record<string, any>,
              });
            }

            setBatchedRecordsCount?.(createdCount);
          }
        }
      }
    } catch (error) {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.message.includes('aborted')
      ) {
        const formattedCreatedRecordsCount = formatNumber(createdCount);
        enqueueWarningSnackBar({
          message: t`Record creation stopped. ${formattedCreatedRecordsCount} records created.`,
          options: {
            duration: 5000,
          },
        });
      } else {
        throw error;
      }
    }

    if (isAborted) {
      const formattedCreatedRecordsCount = formatNumber(createdCount);
      enqueueWarningSnackBar({
        message: t`Record creation stopped. ${formattedCreatedRecordsCount} records created.`,
        options: {
          duration: 5000,
        },
      });
    }

    // Sort rows by original rowIndex for consistent ordering
    rows.sort((a, b) => a.rowIndex - b.rowIndex);

    const result: SpreadsheetImportResult = {
      rows,
      counts: {
        created: rows.filter((r) => r.status === 'created').length,
        failed: rows.filter((r) => r.status === 'failed').length,
        skipped: rows.filter((r) => r.status === 'skipped').length,
      },
    };

    await refetchAggregateQueries({
      objectMetadataNamePlural: objectMetadataItem.namePlural,
    });

    dispatchObjectRecordOperationBrowserEvent({
      objectMetadataItem,
      operation: { type: 'create-many' },
    });

    return result;
  };

  return {
    batchCreateManyRecordsWithResult,
  };
};
