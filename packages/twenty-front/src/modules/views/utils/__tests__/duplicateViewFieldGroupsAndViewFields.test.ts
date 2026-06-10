import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldGroup } from '@/views/types/ViewFieldGroup';
import { duplicateViewFieldGroupsAndViewFields } from '@/views/utils/duplicateViewFieldGroupsAndViewFields';

const newViewId = 'new-view-id';

const makeViewFieldGroup = (
  overrides: Partial<ViewFieldGroup> & { id: string },
): ViewFieldGroup => ({
  name: 'Group',
  position: 0,
  isActive: true,
  isVisible: true,
  viewId: 'old-view-id',
  viewFields: [],
  ...overrides,
});

const makeViewField = (
  overrides: Partial<ViewField> & { id: string; fieldMetadataId: string },
): ViewField => ({
  position: 0,
  isActive: true,
  isVisible: true,
  size: 150,
  ...overrides,
});

describe('duplicateViewFieldGroupsAndViewFields', () => {
  it('should generate new ids for all view field groups and view fields', () => {
    const group = makeViewFieldGroup({ id: 'group-1' });
    const field = makeViewField({
      id: 'field-1',
      fieldMetadataId: 'fm-1',
      viewFieldGroupId: 'group-1',
    });

    const { duplicatedViewFieldGroups, duplicatedViewFields } =
      duplicateViewFieldGroupsAndViewFields({
        viewFieldGroupsToDuplicate: [group],
        viewFieldsToDuplicate: [field],
        newViewId,
      });

    expect(duplicatedViewFieldGroups[0].id).not.toBe('group-1');
    expect(duplicatedViewFields[0].id).not.toBe('field-1');
  });

  it('should remap viewFieldGroupId on duplicated view fields', () => {
    const groups = [
      makeViewFieldGroup({ id: 'group-A', name: 'A', position: 0 }),
      makeViewFieldGroup({ id: 'group-B', name: 'B', position: 1 }),
    ];

    const fields = [
      makeViewField({
        id: 'f-1',
        fieldMetadataId: 'fm-1',
        viewFieldGroupId: 'group-A',
      }),
      makeViewField({
        id: 'f-2',
        fieldMetadataId: 'fm-2',
        viewFieldGroupId: 'group-B',
      }),
      makeViewField({
        id: 'f-3',
        fieldMetadataId: 'fm-3',
        viewFieldGroupId: 'group-A',
      }),
    ];

    const { duplicatedViewFieldGroups, duplicatedViewFields } =
      duplicateViewFieldGroupsAndViewFields({
        viewFieldGroupsToDuplicate: groups,
        viewFieldsToDuplicate: fields,
        newViewId,
      });

    const newGroupAId = duplicatedViewFieldGroups.find(
      (g) => g.name === 'A',
    )!.id;
    const newGroupBId = duplicatedViewFieldGroups.find(
      (g) => g.name === 'B',
    )!.id;

    expect(newGroupAId).not.toBe('group-A');
    expect(newGroupBId).not.toBe('group-B');

    expect(duplicatedViewFields[0].viewFieldGroupId).toBe(newGroupAId);
    expect(duplicatedViewFields[1].viewFieldGroupId).toBe(newGroupBId);
    expect(duplicatedViewFields[2].viewFieldGroupId).toBe(newGroupAId);
  });

  it('should keep viewFieldGroupId as null for fields without a group', () => {
    const field = makeViewField({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      viewFieldGroupId: null,
    });

    const { duplicatedViewFields } = duplicateViewFieldGroupsAndViewFields({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: [field],
      newViewId,
    });

    expect(duplicatedViewFields[0].viewFieldGroupId).toBeNull();
  });

  it('should keep viewFieldGroupId as null for fields with undefined group', () => {
    const field = makeViewField({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      viewFieldGroupId: undefined,
    });

    const { duplicatedViewFields } = duplicateViewFieldGroupsAndViewFields({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: [field],
      newViewId,
    });

    expect(duplicatedViewFields[0].viewFieldGroupId).toBeNull();
  });

  it('should set the new viewId on all duplicated groups and fields', () => {
    const group = makeViewFieldGroup({ id: 'group-1' });
    const field = makeViewField({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      viewFieldGroupId: 'group-1',
    });

    const { duplicatedViewFieldGroups, duplicatedViewFields } =
      duplicateViewFieldGroupsAndViewFields({
        viewFieldGroupsToDuplicate: [group],
        viewFieldsToDuplicate: [field],
        newViewId,
      });

    expect(duplicatedViewFieldGroups[0].viewId).toBe(newViewId);
    expect(duplicatedViewFields[0].viewId).toBe(newViewId);
  });

  it('should preserve field properties like isVisible, size, position, aggregateOperation', () => {
    const field = makeViewField({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      isVisible: false,
      size: 250,
      position: 3,
      viewFieldGroupId: null,
    });

    const { duplicatedViewFields } = duplicateViewFieldGroupsAndViewFields({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: [field],
      newViewId,
    });

    expect(duplicatedViewFields[0].isVisible).toBe(false);
    expect(duplicatedViewFields[0].size).toBe(250);
    expect(duplicatedViewFields[0].position).toBe(3);
    expect(duplicatedViewFields[0].fieldMetadataId).toBe('fm-1');
  });

  it('should preserve group properties like name, position, isVisible', () => {
    const group = makeViewFieldGroup({
      id: 'group-1',
      name: 'Custom Group',
      position: 5,
      isVisible: false,
    });

    const { duplicatedViewFieldGroups } =
      duplicateViewFieldGroupsAndViewFields({
        viewFieldGroupsToDuplicate: [group],
        viewFieldsToDuplicate: [],
        newViewId,
      });

    expect(duplicatedViewFieldGroups[0].name).toBe('Custom Group');
    expect(duplicatedViewFieldGroups[0].position).toBe(5);
    expect(duplicatedViewFieldGroups[0].isVisible).toBe(false);
  });

  it('should handle a complex view with multiple groups, hidden fields, and ungrouped fields', () => {
    const groups = [
      makeViewFieldGroup({
        id: 'grp-info',
        name: 'Info',
        position: 0,
        isVisible: true,
      }),
      makeViewFieldGroup({
        id: 'grp-meta',
        name: 'Metadata',
        position: 1,
        isVisible: false,
      }),
    ];

    const fields = [
      makeViewField({
        id: 'f-name',
        fieldMetadataId: 'fm-name',
        viewFieldGroupId: 'grp-info',
        isVisible: true,
        position: 0,
      }),
      makeViewField({
        id: 'f-email',
        fieldMetadataId: 'fm-email',
        viewFieldGroupId: 'grp-info',
        isVisible: false,
        position: 1,
      }),
      makeViewField({
        id: 'f-created',
        fieldMetadataId: 'fm-created',
        viewFieldGroupId: 'grp-meta',
        isVisible: true,
        position: 2,
      }),
      makeViewField({
        id: 'f-standalone',
        fieldMetadataId: 'fm-standalone',
        viewFieldGroupId: null,
        isVisible: true,
        position: 3,
      }),
    ];

    const { duplicatedViewFieldGroups, duplicatedViewFields } =
      duplicateViewFieldGroupsAndViewFields({
        viewFieldGroupsToDuplicate: groups,
        viewFieldsToDuplicate: fields,
        newViewId,
      });

    expect(duplicatedViewFieldGroups).toHaveLength(2);
    expect(duplicatedViewFields).toHaveLength(4);

    const newInfoGroupId = duplicatedViewFieldGroups.find(
      (g) => g.name === 'Info',
    )!.id;
    const newMetaGroupId = duplicatedViewFieldGroups.find(
      (g) => g.name === 'Metadata',
    )!.id;

    expect(newInfoGroupId).not.toBe('grp-info');
    expect(newMetaGroupId).not.toBe('grp-meta');

    const dupName = duplicatedViewFields.find(
      (f) => f.fieldMetadataId === 'fm-name',
    )!;
    const dupEmail = duplicatedViewFields.find(
      (f) => f.fieldMetadataId === 'fm-email',
    )!;
    const dupCreated = duplicatedViewFields.find(
      (f) => f.fieldMetadataId === 'fm-created',
    )!;
    const dupStandalone = duplicatedViewFields.find(
      (f) => f.fieldMetadataId === 'fm-standalone',
    )!;

    expect(dupName.viewFieldGroupId).toBe(newInfoGroupId);
    expect(dupEmail.viewFieldGroupId).toBe(newInfoGroupId);
    expect(dupEmail.isVisible).toBe(false);
    expect(dupCreated.viewFieldGroupId).toBe(newMetaGroupId);
    expect(dupStandalone.viewFieldGroupId).toBeNull();

    const allIds = [
      ...duplicatedViewFieldGroups.map((g) => g.id),
      ...duplicatedViewFields.map((f) => f.id),
    ];
    const oldIds = ['grp-info', 'grp-meta', 'f-name', 'f-email', 'f-created', 'f-standalone'];

    for (const oldId of oldIds) {
      expect(allIds).not.toContain(oldId);
    }
  });
});
