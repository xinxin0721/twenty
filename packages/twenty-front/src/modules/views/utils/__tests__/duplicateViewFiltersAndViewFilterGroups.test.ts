import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { duplicateViewFiltersAndViewFilterGroups } from '@/views/utils/duplicateViewFiltersAndViewFilterGroups';
import { ViewFilterGroupLogicalOperator, ViewFilterOperand } from 'twenty-shared/types';

const makeViewFilterGroup = (
  overrides: Partial<ViewFilterGroup> & { id: string },
): ViewFilterGroup => ({
  viewId: 'old-view-id',
  logicalOperator: ViewFilterGroupLogicalOperator.AND,
  ...overrides,
});

const makeViewFilter = (
  overrides: Partial<ViewFilter> & {
    id: string;
    fieldMetadataId: string;
  },
): ViewFilter => ({
  operand: ViewFilterOperand.CONTAINS,
  value: 'test',
  ...overrides,
});

describe('duplicateViewFiltersAndViewFilterGroups', () => {
  it('should generate new ids for all filter groups and filters', () => {
    const group = makeViewFilterGroup({ id: 'fg-1' });
    const filter = makeViewFilter({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      viewFilterGroupId: 'fg-1',
    });

    const { duplicatedViewFilterGroups, duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [group],
        viewFiltersToDuplicate: [filter],
      });

    expect(duplicatedViewFilterGroups[0].id).not.toBe('fg-1');
    expect(duplicatedViewFilters[0].id).not.toBe('f-1');
  });

  it('should remap viewFilterGroupId on duplicated filters', () => {
    const groups = [
      makeViewFilterGroup({
        id: 'fg-A',
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
      }),
      makeViewFilterGroup({
        id: 'fg-B',
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
      }),
    ];

    const filters = [
      makeViewFilter({
        id: 'f-1',
        fieldMetadataId: 'fm-1',
        viewFilterGroupId: 'fg-A',
      }),
      makeViewFilter({
        id: 'f-2',
        fieldMetadataId: 'fm-2',
        viewFilterGroupId: 'fg-B',
      }),
    ];

    const { duplicatedViewFilterGroups, duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: groups,
        viewFiltersToDuplicate: filters,
      });

    const newGroupA = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.AND,
    )!;
    const newGroupB = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.OR,
    )!;

    expect(duplicatedViewFilters[0].viewFilterGroupId).toBe(newGroupA.id);
    expect(duplicatedViewFilters[1].viewFilterGroupId).toBe(newGroupB.id);
  });

  it('should remap parentViewFilterGroupId for nested filter groups', () => {
    const rootGroup = makeViewFilterGroup({
      id: 'fg-root',
      parentViewFilterGroupId: undefined,
    });
    const childGroup = makeViewFilterGroup({
      id: 'fg-child',
      parentViewFilterGroupId: 'fg-root',
    });

    const { duplicatedViewFilterGroups } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [rootGroup, childGroup],
        viewFiltersToDuplicate: [],
      });

    const newRoot = duplicatedViewFilterGroups[0];
    const newChild = duplicatedViewFilterGroups[1];

    expect(newRoot.id).not.toBe('fg-root');
    expect(newChild.id).not.toBe('fg-child');
    expect(newRoot.parentViewFilterGroupId).toBeUndefined();
    expect(newChild.parentViewFilterGroupId).toBe(newRoot.id);
  });

  it('should handle deeply nested filter groups (3 levels)', () => {
    const level1 = makeViewFilterGroup({
      id: 'fg-L1',
      parentViewFilterGroupId: undefined,
      logicalOperator: ViewFilterGroupLogicalOperator.AND,
    });
    const level2 = makeViewFilterGroup({
      id: 'fg-L2',
      parentViewFilterGroupId: 'fg-L1',
      logicalOperator: ViewFilterGroupLogicalOperator.OR,
    });
    const level3 = makeViewFilterGroup({
      id: 'fg-L3',
      parentViewFilterGroupId: 'fg-L2',
      logicalOperator: ViewFilterGroupLogicalOperator.NOT,
    });

    const leafFilter = makeViewFilter({
      id: 'f-leaf',
      fieldMetadataId: 'fm-leaf',
      viewFilterGroupId: 'fg-L3',
    });

    const { duplicatedViewFilterGroups, duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [level1, level2, level3],
        viewFiltersToDuplicate: [leafFilter],
      });

    const newL1 = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.AND,
    )!;
    const newL2 = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.OR,
    )!;
    const newL3 = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.NOT,
    )!;

    expect(newL1.parentViewFilterGroupId).toBeUndefined();
    expect(newL2.parentViewFilterGroupId).toBe(newL1.id);
    expect(newL3.parentViewFilterGroupId).toBe(newL2.id);
    expect(duplicatedViewFilters[0].viewFilterGroupId).toBe(newL3.id);

    const allNewIds = duplicatedViewFilterGroups.map((g) => g.id);

    expect(allNewIds).not.toContain('fg-L1');
    expect(allNewIds).not.toContain('fg-L2');
    expect(allNewIds).not.toContain('fg-L3');
  });

  it('should handle filters without viewFilterGroupId', () => {
    const filter = makeViewFilter({
      id: 'f-1',
      fieldMetadataId: 'fm-1',
      viewFilterGroupId: undefined,
    });

    const { duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [],
        viewFiltersToDuplicate: [filter],
      });

    expect(duplicatedViewFilters[0].viewFilterGroupId).toBeUndefined();
  });

  it('should preserve filter properties like value, operand, positionInViewFilterGroup', () => {
    const group = makeViewFilterGroup({ id: 'fg-1' });
    const filter = makeViewFilter({
      id: 'f-1',
      fieldMetadataId: 'fm-city',
      viewFilterGroupId: 'fg-1',
      operand: ViewFilterOperand.DOES_NOT_CONTAIN,
      value: 'Paris',
      positionInViewFilterGroup: 2,
      subFieldName: 'city',
    });

    const { duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [group],
        viewFiltersToDuplicate: [filter],
      });

    const dup = duplicatedViewFilters[0];

    expect(dup.fieldMetadataId).toBe('fm-city');
    expect(dup.operand).toBe(ViewFilterOperand.DOES_NOT_CONTAIN);
    expect(dup.value).toBe('Paris');
    expect(dup.positionInViewFilterGroup).toBe(2);
    expect(dup.subFieldName).toBe('city');
  });

  it('should handle a complex view with nested groups, multiple filters per group, and sibling groups', () => {
    const root = makeViewFilterGroup({
      id: 'fg-root',
      parentViewFilterGroupId: undefined,
      logicalOperator: ViewFilterGroupLogicalOperator.AND,
    });
    const childA = makeViewFilterGroup({
      id: 'fg-childA',
      parentViewFilterGroupId: 'fg-root',
      logicalOperator: ViewFilterGroupLogicalOperator.OR,
    });
    const childB = makeViewFilterGroup({
      id: 'fg-childB',
      parentViewFilterGroupId: 'fg-root',
      logicalOperator: ViewFilterGroupLogicalOperator.AND,
    });
    const grandchild = makeViewFilterGroup({
      id: 'fg-grandchild',
      parentViewFilterGroupId: 'fg-childA',
      logicalOperator: ViewFilterGroupLogicalOperator.NOT,
    });

    const filters = [
      makeViewFilter({
        id: 'f-1',
        fieldMetadataId: 'fm-1',
        viewFilterGroupId: 'fg-childA',
        positionInViewFilterGroup: 0,
      }),
      makeViewFilter({
        id: 'f-2',
        fieldMetadataId: 'fm-2',
        viewFilterGroupId: 'fg-childA',
        positionInViewFilterGroup: 1,
      }),
      makeViewFilter({
        id: 'f-3',
        fieldMetadataId: 'fm-3',
        viewFilterGroupId: 'fg-childB',
        positionInViewFilterGroup: 0,
      }),
      makeViewFilter({
        id: 'f-4',
        fieldMetadataId: 'fm-4',
        viewFilterGroupId: 'fg-grandchild',
        positionInViewFilterGroup: 0,
      }),
    ];

    const { duplicatedViewFilterGroups, duplicatedViewFilters } =
      duplicateViewFiltersAndViewFilterGroups({
        viewFilterGroupsToDuplicate: [root, childA, childB, grandchild],
        viewFiltersToDuplicate: filters,
      });

    expect(duplicatedViewFilterGroups).toHaveLength(4);
    expect(duplicatedViewFilters).toHaveLength(4);

    const newRoot = duplicatedViewFilterGroups.find(
      (g) =>
        g.logicalOperator === ViewFilterGroupLogicalOperator.AND &&
        !g.parentViewFilterGroupId,
    )!;
    const newChildA = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.OR,
    )!;
    const newChildB = duplicatedViewFilterGroups.find(
      (g) =>
        g.logicalOperator === ViewFilterGroupLogicalOperator.AND &&
        g.parentViewFilterGroupId,
    )!;
    const newGrandchild = duplicatedViewFilterGroups.find(
      (g) => g.logicalOperator === ViewFilterGroupLogicalOperator.NOT,
    )!;

    expect(newRoot.parentViewFilterGroupId).toBeUndefined();
    expect(newChildA.parentViewFilterGroupId).toBe(newRoot.id);
    expect(newChildB.parentViewFilterGroupId).toBe(newRoot.id);
    expect(newGrandchild.parentViewFilterGroupId).toBe(newChildA.id);

    const filtersInChildA = duplicatedViewFilters.filter(
      (f) => f.viewFilterGroupId === newChildA.id,
    );
    const filtersInChildB = duplicatedViewFilters.filter(
      (f) => f.viewFilterGroupId === newChildB.id,
    );
    const filtersInGrandchild = duplicatedViewFilters.filter(
      (f) => f.viewFilterGroupId === newGrandchild.id,
    );

    expect(filtersInChildA).toHaveLength(2);
    expect(filtersInChildB).toHaveLength(1);
    expect(filtersInGrandchild).toHaveLength(1);

    const allOldIds = [
      'fg-root', 'fg-childA', 'fg-childB', 'fg-grandchild',
      'f-1', 'f-2', 'f-3', 'f-4',
    ];
    const allNewIds = [
      ...duplicatedViewFilterGroups.map((g) => g.id),
      ...duplicatedViewFilters.map((f) => f.id),
    ];

    for (const oldId of allOldIds) {
      expect(allNewIds).not.toContain(oldId);
    }
  });
});
