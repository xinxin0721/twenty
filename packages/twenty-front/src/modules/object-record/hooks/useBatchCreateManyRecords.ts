import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import {
  useCreateManyRecords,
  type useCreateManyRecordsProps,
} from '@/object-record/hooks/useCreateManyRecords';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { type SpreadsheetImportBatchResult } from '@/spreadsheet-import/types/SpreadsheetImportBatchResult';
import { extractErrorMessageFromBatchError } from '@/spreadsheet-import/utils/extractErrorMessageFromBatchError';
import { useSnackBar } from '@/ui/feedback/snack-bar-manager/hooks/useSnackBar';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { t } from '@lingui/core/macro';

export const useBatchCreateManyRecords = <
  CreatedObjectRecord extends ObjectRecord = ObjectRecord,
>({
  objectNameSingular,
  recordGqlFields,
  shouldMatchRootQueryFilter,
  skipPostOptimisticEffect = false,
  mutationBatchSize = DEFAULT_MUTATION_BATCH_SIZE,
  setBatchedRecordsCount,
  abortController,
}: useCreateManyRecordsProps & {
  mutationBatchSize?: number;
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

  const batchCreateManyRecords = async ({
    recordsToCreate,
    upsert,
  }: {
    recordsToCreate: Partial<CreatedObjectRecord>[];
    upsert?: boolean;
  }) => {
    const numberOfBatches = Math.ceil(
      recordsToCreate.length / mutationBatchSize,
    );

    setBatchedRecordsCount?.(0);

    const allCreatedRecords = [];
    const batchResults: SpreadsheetImportBatchResult[] = [];
    let processedCount = 0;

    for (let batchIndex = 0; batchIndex < numberOfBatches; batchIndex++) {
      const batchStart = batchIndex * mutationBatchSize;
      const batchEnd = Math.min(
        batchStart + mutationBatchSize,
        recordsToCreate.length,
      );
      const batchedRecordsToCreate = recordsToCreate.slice(
        batchStart,
        batchEnd,
      );
      const batchRecordCount = batchedRecordsToCreate.length;

      try {
        const createdRecords = await createManyRecords({
          recordsToCreate: batchedRecordsToCreate,
          upsert,
          abortController,
        });

        allCreatedRecords.push(...createdRecords);
        batchResults.push({
          batchIndex,
          status: 'success',
          recordCount: batchRecordCount,
        });
      } catch (error) {
        if (
          CombinedGraphQLErrors.is(error) &&
          error.message.includes('aborted')
        ) {
          const formattedProcessedCount = formatNumber(processedCount);
          enqueueWarningSnackBar({
            message: t`Record creation stopped. ${formattedProcessedCount} records created.`,
            options: {
              duration: 5000,
            },
          });
          break;
        }

        batchResults.push({
          batchIndex,
          status: 'error',
          recordCount: batchRecordCount,
          errorMessage: extractErrorMessageFromBatchError(error),
        });
      }

      processedCount += batchRecordCount;
      setBatchedRecordsCount?.(processedCount);
    }

    await refetchAggregateQueries({
      objectMetadataNamePlural: objectMetadataItem.namePlural,
    });

    dispatchObjectRecordOperationBrowserEvent({
      objectMetadataItem,
      operation: { type: 'create-many' },
    });

    return { createdRecords: allCreatedRecords, batchResults };
  };

  return {
    batchCreateManyRecords,
  };
};
