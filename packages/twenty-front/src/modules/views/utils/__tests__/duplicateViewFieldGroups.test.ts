import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldGroup } from '@/views/types/ViewFieldGroup';
import { duplicateViewFieldGroups } from '@/views/utils/duplicateViewFieldGroups';

describe('duplicateViewFieldGroups', () => {
  it('should return empty arrays when given empty inputs', () => {
    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: [],
    });

    expect(result.duplicatedViewFieldGroups).toEqual([]);
    expect(result.duplicatedViewFields).toEqual([]);
  });

  it('should duplicate fields without groups, assigning new IDs and keeping viewFieldGroupId null', () => {
    const fields: ViewField[] = [
      {
        id: 'field-1',
        fieldMetadataId: 'fm-1',
        position: 0,
        isActive: true,
        isVisible: true,
        size: 150,
        viewFieldGroupId: null,
      },
      {
        id: 'field-2',
        fieldMetadataId: 'fm-2',
        position: 1,
        isActive: true,
        isVisible: false,
        size: 200,
        viewFieldGroupId: undefined,
      },
    ];

    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: fields,
    });

    expect(result.duplicatedViewFieldGroups).toEqual([]);
    expect(result.duplicatedViewFields).toHaveLength(2);

    expect(result.duplicatedViewFields[0].id).not.toBe('field-1');
    expect(result.duplicatedViewFields[0].fieldMetadataId).toBe('fm-1');
    expect(result.duplicatedViewFields[0].position).toBe(0);
    expect(result.duplicatedViewFields[0].isVisible).toBe(true);
    expect(result.duplicatedViewFields[0].size).toBe(150);
    expect(result.duplicatedViewFields[0].viewFieldGroupId).toBeNull();

    expect(result.duplicatedViewFields[1].id).not.toBe('field-2');
    expect(result.duplicatedViewFields[1].fieldMetadataId).toBe('fm-2');
    expect(result.duplicatedViewFields[1].isVisible).toBe(false);
    expect(result.duplicatedViewFields[1].viewFieldGroupId).toBeUndefined();
  });

  it('should duplicate a single group with multiple fields, remapping all IDs', () => {
    const groups: Omit<ViewFieldGroup, 'viewFields'>[] = [
      {
        id: 'group-1',
        name: 'Details',
        position: 0,
        isVisible: true,
        isActive: true,
      },
    ];

    const fields: ViewField[] = [
      {
        id: 'field-1',
        fieldMetadataId: 'fm-1',
        position: 0,
        isActive: true,
        isVisible: true,
        size: 150,
        viewFieldGroupId: 'group-1',
      },
      {
        id: 'field-2',
        fieldMetadataId: 'fm-2',
        position: 1,
        isActive: true,
        isVisible: true,
        size: 200,
        viewFieldGroupId: 'group-1',
      },
    ];

    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: groups,
      viewFieldsToDuplicate: fields,
    });

    expect(result.duplicatedViewFieldGroups).toHaveLength(1);
    expect(result.duplicatedViewFieldGroups[0].id).not.toBe('group-1');
    expect(result.duplicatedViewFieldGroups[0].name).toBe('Details');
    expect(result.duplicatedViewFieldGroups[0].position).toBe(0);
    expect(result.duplicatedViewFieldGroups[0].isVisible).toBe(true);

    const newGroupId = result.duplicatedViewFieldGroups[0].id;

    expect(result.duplicatedViewFields).toHaveLength(2);
    expect(result.duplicatedViewFields[0].id).not.toBe('field-1');
    expect(result.duplicatedViewFields[0].viewFieldGroupId).toBe(newGroupId);
    expect(result.duplicatedViewFields[0].fieldMetadataId).toBe('fm-1');

    expect(result.duplicatedViewFields[1].id).not.toBe('field-2');
    expect(result.duplicatedViewFields[1].viewFieldGroupId).toBe(newGroupId);
    expect(result.duplicatedViewFields[1].fieldMetadataId).toBe('fm-2');
  });

  it('should handle multiple groups with fields split across them', () => {
    const groups: Omit<ViewFieldGroup, 'viewFields'>[] = [
      {
        id: 'group-a',
        name: 'General',
        position: 0,
        isVisible: true,
        isActive: true,
      },
      {
        id: 'group-b',
        name: 'Advanced',
        position: 1,
        isVisible: false,
        isActive: true,
      },
    ];

    const fields: ViewField[] = [
      {
        id: 'field-1',
        fieldMetadataId: 'fm-1',
        position: 0,
        isActive: true,
        isVisible: true,
        size: 100,
        viewFieldGroupId: 'group-a',
      },
      {
        id: 'field-2',
        fieldMetadataId: 'fm-2',
        position: 1,
        isActive: true,
        isVisible: true,
        size: 200,
        viewFieldGroupId: 'group-b',
      },
      {
        id: 'field-3',
        fieldMetadataId: 'fm-3',
        position: 2,
        isActive: true,
        isVisible: true,
        size: 300,
        viewFieldGroupId: null,
      },
    ];

    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: groups,
      viewFieldsToDuplicate: fields,
    });

    expect(result.duplicatedViewFieldGroups).toHaveLength(2);

    const newGroupAId = result.duplicatedViewFieldGroups[0].id;
    const newGroupBId = result.duplicatedViewFieldGroups[1].id;

    expect(newGroupAId).not.toBe('group-a');
    expect(newGroupBId).not.toBe('group-b');
    expect(newGroupAId).not.toBe(newGroupBId);

    expect(result.duplicatedViewFieldGroups[0].name).toBe('General');
    expect(result.duplicatedViewFieldGroups[1].name).toBe('Advanced');
    expect(result.duplicatedViewFieldGroups[1].isVisible).toBe(false);

    expect(result.duplicatedViewFields).toHaveLength(3);
    expect(result.duplicatedViewFields[0].viewFieldGroupId).toBe(newGroupAId);
    expect(result.duplicatedViewFields[1].viewFieldGroupId).toBe(newGroupBId);
    expect(result.duplicatedViewFields[2].viewFieldGroupId).toBeNull();
  });

  it('should set viewFieldGroupId to null when field references a non-existent group', () => {
    const fields: ViewField[] = [
      {
        id: 'field-1',
        fieldMetadataId: 'fm-1',
        position: 0,
        isActive: true,
        isVisible: true,
        size: 100,
        viewFieldGroupId: 'non-existent-group',
      },
    ];

    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: [],
      viewFieldsToDuplicate: fields,
    });

    expect(result.duplicatedViewFields).toHaveLength(1);
    expect(result.duplicatedViewFields[0].viewFieldGroupId).toBeNull();
  });

  it('should produce unique IDs for all duplicated entities', () => {
    const groups: Omit<ViewFieldGroup, 'viewFields'>[] = [
      {
        id: 'group-1',
        name: 'Group 1',
        position: 0,
        isVisible: true,
        isActive: true,
      },
      {
        id: 'group-2',
        name: 'Group 2',
        position: 1,
        isVisible: true,
        isActive: true,
      },
    ];

    const fields: ViewField[] = [
      {
        id: 'field-1',
        fieldMetadataId: 'fm-1',
        position: 0,
        isActive: true,
        isVisible: true,
        size: 100,
        viewFieldGroupId: 'group-1',
      },
      {
        id: 'field-2',
        fieldMetadataId: 'fm-2',
        position: 1,
        isActive: true,
        isVisible: true,
        size: 100,
        viewFieldGroupId: 'group-2',
      },
    ];

    const result = duplicateViewFieldGroups({
      viewFieldGroupsToDuplicate: groups,
      viewFieldsToDuplicate: fields,
    });

    const allNewIds = [
      ...result.duplicatedViewFieldGroups.map((g) => g.id),
      ...result.duplicatedViewFields.map((f) => f.id),
    ];

    const uniqueIds = new Set(allNewIds);
    expect(uniqueIds.size).toBe(allNewIds.length);

    const sourceIds = [
      'group-1',
      'group-2',
      'field-1',
      'field-2',
    ];
    for (const newId of allNewIds) {
      expect(sourceIds).not.toContain(newId);
    }
  });
});
