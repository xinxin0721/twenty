import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldGroup } from '@/views/types/ViewFieldGroup';
import { v4 } from 'uuid';
import { isDefined } from 'twenty-shared/utils';

export const duplicateViewFieldGroups = ({
  viewFieldGroupsToDuplicate,
  viewFieldsToDuplicate,
}: {
  viewFieldGroupsToDuplicate: Omit<ViewFieldGroup, 'viewFields'>[];
  viewFieldsToDuplicate: ViewField[];
}) => {
  const oldViewFieldGroupIdToNewViewFieldGroupIdMap = new Map<
    string,
    string
  >();

  for (const viewFieldGroupToCopy of viewFieldGroupsToDuplicate) {
    oldViewFieldGroupIdToNewViewFieldGroupIdMap.set(
      viewFieldGroupToCopy.id,
      v4(),
    );
  }

  const duplicatedViewFieldGroups = viewFieldGroupsToDuplicate.map(
    (viewFieldGroupToCopy) => {
      const newViewFieldGroupId =
        oldViewFieldGroupIdToNewViewFieldGroupIdMap.get(
          viewFieldGroupToCopy.id,
        );

      if (!isDefined(newViewFieldGroupId)) {
        throw new Error(
          `Failed to find new id for view field group ${viewFieldGroupToCopy.id}`,
        );
      }

      return {
        id: newViewFieldGroupId,
        name: viewFieldGroupToCopy.name,
        position: viewFieldGroupToCopy.position,
        isVisible: viewFieldGroupToCopy.isVisible,
        isActive: viewFieldGroupToCopy.isActive,
      } satisfies Omit<ViewFieldGroup, 'viewFields' | 'viewId'>;
    },
  );

  const duplicatedViewFields = viewFieldsToDuplicate.map((viewField) => {
    const oldViewFieldGroupId = viewField.viewFieldGroupId;

    const newViewFieldGroupId = isDefined(oldViewFieldGroupId)
      ? (oldViewFieldGroupIdToNewViewFieldGroupIdMap.get(
          oldViewFieldGroupId,
        ) ?? null)
      : oldViewFieldGroupId;

    return {
      ...viewField,
      id: v4(),
      viewFieldGroupId: newViewFieldGroupId,
    } satisfies ViewField;
  });

  return {
    duplicatedViewFieldGroups,
    duplicatedViewFields,
  };
};
