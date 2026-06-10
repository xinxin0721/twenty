import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { duplicateViewFiltersAndViewFilterGroups } from '@/views/utils/duplicateViewFiltersAndViewFilterGroups';
import { ViewFilterOperand } from 'twenty-shared/types';
import { ViewFilterGroupLogicalOperator } from '~/generated-metadata/graphql';

describe('duplicateViewFiltersAndViewFilterGroups', () => {
  it('should return empty arrays when given empty inputs', () => {
    const result = duplicateViewFiltersAndViewFilterGroups({
      viewFilterGroupsToDuplicate: [],
      viewFiltersToDuplicate: [],
    });

    expect(result.duplicatedViewFilterGroups).toEqual([]);
    expect(result.duplicatedViewFilters).toEqual([]);
  });

  it('should duplicate standalone filters without groups', () => {
    const filters: ViewFilter[] = [
      {
        id: 'filter-1',
        fieldMetadataId: 'fm-1',
        operand: ViewFilterOperand.CONTAINS,
        value: 'test',
        viewFilterGroupId: null,
        positionInViewFilterGroup: null,
      },
      {
        id: 'filter-2',
        fieldMetadataId: 'fm-2',
        operand: ViewFilterOperand.IS,
        value: 'active',
        viewFilterGroupId: undefined,
        positionInViewFilterGroup: null,
      },
    ];

    const result = duplicateViewFiltersAndViewFilterGroups({
      viewFilterGroupsToDuplicate: [],
      viewFiltersToDuplicate: filters,
    });

    expect(result.duplicatedViewFilterGroups).toEqual([]);
    expect(result.duplicatedViewFilters).toHaveLength(2);

    expect(result.duplicatedViewFilters[0].id).not.toBe('filter-1');
    expect(result.duplicatedViewFilters[0].fieldMetadataId).toBe('fm-1');
    expect(result.duplicatedViewFilters[0].operand).toBe(
      ViewFilterOperand.CONTAINS,
    );
    expect(result.duplicatedViewFilters[0].value).toBe('test');
    expect(result.duplicatedViewFilters[0].viewFilterGroupId).toBeUndefined();

    expect(result.duplicatedViewFilters[1].id).not.toBe('filter-2');
    expect(result.duplicatedViewFilters[1].fieldMetadataId).toBe('fm-2');
    expect(result.duplicatedViewFilters[1].viewFilterGroupId).toBeUndefined();
  });

  it('should duplicate a single group with filters, remapping all IDs', () => {
    const filterGroups: ViewFilterGroup[] = [
      {
        id: 'group-1',
        viewId: 'view-1',
        parentViewFilterGroupId: null,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 0,
      },
    ];

    const filters: ViewFilter[] = [
      {
        id: 'filter-1',
        fieldMetadataId: 'fm-1',
        operand: ViewFilterOperand.CONTAINS,
        value: 'hello',
        viewFilterGroupId: 'group-1',
        positionInViewFilterGroup: 0,
      },
      {
        id: 'filter-2',
        fieldMetadataId: 'fm-2',
        operand: ViewFilterOperand.IS_NOT,
        value: 'draft',
        viewFilterGroupId: 'group-1',
        positionInViewFilterGroup: 1,
      },
    ];

    const result = duplicateViewFiltersAndViewFilterGroups({
      viewFilterGroupsToDuplicate: filterGroups,
      viewFiltersToDuplicate: filters,
    });

    expect(result.duplicatedViewFilterGroups).toHaveLength(1);
    const newGroupId = result.duplicatedViewFilterGroups[0].id;
    expect(newGroupId).not.toBe('group-1');
    expect(result.duplicatedViewFilterGroups[0].logicalOperator).toBe(
      ViewFilterGroupLogicalOperator.AND,
    );
    expect(
      result.duplicatedViewFilterGroups[0].parentViewFilterGroupId,
    ).toBeUndefined();

    expect(result.duplicatedViewFilters).toHaveLength(2);
    expect(result.duplicatedViewFilters[0].viewFilterGroupId).toBe(newGroupId);
    expect(result.duplicatedViewFilters[0].fieldMetadataId).toBe('fm-1');
    expect(result.duplicatedViewFilters[1].viewFilterGroupId).toBe(newGroupId);
    expect(result.duplicatedViewFilters[1].fieldMetadataId).toBe('fm-2');
  });

  it('should correctly remap nested filter groups (parent + 2 children with filters)', () => {
    const filterGroups: ViewFilterGroup[] = [
      {
        id: 'parent-group',
        viewId: 'view-1',
        parentViewFilterGroupId: null,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 0,
      },
      {
        id: 'child-group-1',
        viewId: 'view-1',
        parentViewFilterGroupId: 'parent-group',
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
        positionInViewFilterGroup: 0,
      },
      {
        id: 'child-group-2',
        viewId: 'view-1',
        parentViewFilterGroupId: 'parent-group',
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 1,
      },
    ];

    const filters: ViewFilter[] = [
      {
        id: 'filter-parent',
        fieldMetadataId: 'fm-1',
        operand: ViewFilterOperand.IS,
        value: 'active',
        viewFilterGroupId: 'parent-group',
        positionInViewFilterGroup: 0,
      },
      {
        id: 'filter-child1',
        fieldMetadataId: 'fm-2',
        operand: ViewFilterOperand.CONTAINS,
        value: 'urgent',
        viewFilterGroupId: 'child-group-1',
        positionInViewFilterGroup: 0,
      },
      {
        id: 'filter-child2a',
        fieldMetadataId: 'fm-3',
        operand: ViewFilterOperand.IS_NOT,
        value: 'closed',
        viewFilterGroupId: 'child-group-2',
        positionInViewFilterGroup: 0,
      },
      {
        id: 'filter-child2b',
        fieldMetadataId: 'fm-4',
        operand: ViewFilterOperand.CONTAINS,
        value: 'high-priority',
        viewFilterGroupId: 'child-group-2',
        positionInViewFilterGroup: 1,
      },
    ];

    const result = duplicateViewFiltersAndViewFilterGroups({
      viewFilterGroupsToDuplicate: filterGroups,
      viewFiltersToDuplicate: filters,
    });

    expect(result.duplicatedViewFilterGroups).toHaveLength(3);

    const newParentGroup = result.duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.AND &&
        !isDefined(g.parentViewFilterGroupId),
    );
    expect(newParentGroup).toBeDefined();
    expect(newParentGroup!.id).not.toBe('parent-group');

    const newChildGroup1 = result.duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.OR,
    );
    expect(newChildGroup1).toBeDefined();
    expect(newChildGroup1!.id).not.toBe('child-group-1');
    expect(newChildGroup1!.parentViewFilterGroupId).toBe(newParentGroup!.id);

    const newChildGroup2 = result.duplicatedViewFilterGroups.find(
      (g) =>
        g.logicalOperator === ViewFilterGroupLogicalOperator.AND &&
        g.id !== newParentGroup!.id,
    );
    expect(newChildGroup2).toBeDefined();
    expect(newChildGroup2!.id).not.toBe('child-group-2');
    expect(newChildGroup2!.parentViewFilterGroupId).toBe(newParentGroup!.id);

    expect(result.duplicatedViewFilters).toHaveLength(4);

    const parentFilter = result.duplicatedViewFilters.find(
      (f) => f.fieldMetadataId === 'fm-1',
    );
    expect(parentFilter!.viewFilterGroupId).toBe(newParentGroup!.id);

    const child1Filter = result.duplicatedViewFilters.find(
      (f) => f.fieldMetadataId === 'fm-2',
    );
    expect(child1Filter!.viewFilterGroupId).toBe(newChildGroup1!.id);

    const child2aFilter = result.duplicatedViewFilters.find(
      (f) => f.fieldMetadataId === 'fm-3',
    );
    expect(child2aFilter!.viewFilterGroupId).toBe(newChildGroup2!.id);

    const child2bFilter = result.duplicatedViewFilters.find(
      (f) => f.fieldMetadataId === 'fm-4',
    );
    expect(child2bFilter!.viewFilterGroupId).toBe(newChildGroup2!.id);
  });

  it('should produce unique IDs that differ from all source IDs', () => {
    const filterGroups: ViewFilterGroup[] = [
      {
        id: 'group-1',
        viewId: 'view-1',
        parentViewFilterGroupId: null,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 0,
      },
      {
        id: 'group-2',
        viewId: 'view-1',
        parentViewFilterGroupId: 'group-1',
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
        positionInViewFilterGroup: 0,
      },
    ];

    const filters: ViewFilter[] = [
      {
        id: 'filter-1',
        fieldMetadataId: 'fm-1',
        operand: ViewFilterOperand.CONTAINS,
        value: 'test',
        viewFilterGroupId: 'group-1',
        positionInViewFilterGroup: 0,
      },
      {
        id: 'filter-2',
        fieldMetadataId: 'fm-2',
        operand: ViewFilterOperand.IS,
        value: 'active',
        viewFilterGroupId: 'group-2',
        positionInViewFilterGroup: 0,
      },
    ];

    const result = duplicateViewFiltersAndViewFilterGroups({
      viewFilterGroupsToDuplicate: filterGroups,
      viewFiltersToDuplicate: filters,
    });

    const allNewIds = [
      ...result.duplicatedViewFilterGroups.map((g) => g.id),
      ...result.duplicatedViewFilters.map((f) => f.id),
    ];

    const uniqueIds = new Set(allNewIds);
    expect(uniqueIds.size).toBe(allNewIds.length);

    const sourceIds = ['group-1', 'group-2', 'filter-1', 'filter-2'];
    for (const newId of allNewIds) {
      expect(sourceIds).not.toContain(newId);
    }
  });
});

const isDefined = <T>(value: T | undefined | null): value is T =>
  value !== undefined && value !== null;
