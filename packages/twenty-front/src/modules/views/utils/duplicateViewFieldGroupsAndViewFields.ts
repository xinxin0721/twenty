import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldGroup } from '@/views/types/ViewFieldGroup';
import { v4 } from 'uuid';
import { isDefined } from 'twenty-shared/utils';

export const duplicateViewFieldGroupsAndViewFields = ({
  viewFieldGroupsToDuplicate,
  viewFieldsToDuplicate,
  newViewId,
}: {
  viewFieldGroupsToDuplicate: ViewFieldGroup[];
  viewFieldsToDuplicate: ViewField[];
  newViewId: string;
}) => {
  const oldViewFieldGroupIdToNewViewFieldGroupIdMap = new Map<string, string>();

  for (const viewFieldGroup of viewFieldGroupsToDuplicate) {
    oldViewFieldGroupIdToNewViewFieldGroupIdMap.set(viewFieldGroup.id, v4());
  }

  const duplicatedViewFieldGroups = viewFieldGroupsToDuplicate.map(
    (viewFieldGroup) => {
      const newId = oldViewFieldGroupIdToNewViewFieldGroupIdMap.get(
        viewFieldGroup.id,
      );

      if (!isDefined(newId)) {
        throw new Error(
          `Failed to find new id for view field group ${viewFieldGroup.id}`,
        );
      }

      return {
        id: newId,
        name: viewFieldGroup.name,
        position: viewFieldGroup.position,
        isVisible: viewFieldGroup.isVisible,
        viewId: newViewId,
      };
    },
  );

  const duplicatedViewFields = viewFieldsToDuplicate.map((viewField) => ({
    id: v4(),
    fieldMetadataId: viewField.fieldMetadataId,
    position: viewField.position,
    isVisible: viewField.isVisible,
    size: viewField.size,
    aggregateOperation: viewField.aggregateOperation,
    viewFieldGroupId: isDefined(viewField.viewFieldGroupId)
      ? (oldViewFieldGroupIdToNewViewFieldGroupIdMap.get(
          viewField.viewFieldGroupId,
        ) ?? null)
      : (viewField.viewFieldGroupId ?? null),
    viewId: newViewId,
  }));

  return {
    duplicatedViewFieldGroups,
    duplicatedViewFields,
  };
};
