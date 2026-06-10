import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';

const VIEW_GQL_FIELDS_FOR_RENAME_TEST = `
  id
  name
  key
  type
  isCustom
  deletedAt
`;

type TestView = {
  id: string;
  name: string;
  key: string | null;
  type: string;
  isCustom: boolean;
  deletedAt: string | null;
};

describe('Rename object metadata should cascade view name updates', () => {
  let createdObjectMetadataId: string;

  afterEach(async () => {
    if (createdObjectMetadataId) {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: createdObjectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: createdObjectMetadataId },
      });
    }
  });

  it('should update literal-named views when object labelSingular changes', async () => {
    const {
      data: {
        createOneObject: { id },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'widgetForRenameCascade',
        namePlural: 'widgetsForRenameCascade',
        labelSingular: 'Widget For Cascade',
        labelPlural: 'Widgets For Cascade',
        icon: 'IconList',
      },
    });

    createdObjectMetadataId = id;

    // Verify initial views
    const { data: initialViewsData } = await findViews({
      objectMetadataId: id,
      gqlFields: VIEW_GQL_FIELDS_FOR_RENAME_TEST,
      expectToFail: false,
    });

    jestExpectToBeDefined(initialViewsData);

    const initialViews = initialViewsData.getViews as TestView[];

    expect(initialViews.length).toBeGreaterThanOrEqual(2);

    // Find the INDEX view (key = 'INDEX', name resolves from template at read time)
    const indexView = initialViews.find((view) => view.key === 'INDEX');

    jestExpectToBeDefined(indexView);
    // Template resolves to "All {labelPlural}" at read time
    expect(indexView.name).toBe('All Widgets For Cascade');

    // Find the literal-named Record Page Fields view (key = null, name is baked in at creation)
    const recordPageFieldsView = initialViews.find(
      (view) =>
        view.key === null &&
        view.name === 'Widget For Cascade Record Page Fields',
    );

    jestExpectToBeDefined(recordPageFieldsView);

    // Rename the object
    await updateOneObjectMetadata({
      expectToFail: false,
      gqlFields: 'id nameSingular namePlural labelSingular labelPlural',
      input: {
        idToUpdate: id,
        updatePayload: {
          nameSingular: 'gadgetForRenameCascade',
          namePlural: 'gadgetsForRenameCascade',
          labelSingular: 'Gadget For Cascade',
          labelPlural: 'Gadgets For Cascade',
        },
      },
    });

    // Verify views after rename
    const { data: updatedViewsData } = await findViews({
      objectMetadataId: id,
      gqlFields: VIEW_GQL_FIELDS_FOR_RENAME_TEST,
      expectToFail: false,
    });

    jestExpectToBeDefined(updatedViewsData);

    const updatedViews = updatedViewsData.getViews as TestView[];

    // Template view resolves dynamically — name changes automatically with new labelPlural
    const updatedIndexView = updatedViews.find(
      (view) => view.id === indexView.id,
    );

    jestExpectToBeDefined(updatedIndexView);
    expect(updatedIndexView.name).toBe('All Gadgets For Cascade');

    // Literal-named view SHOULD be updated by the cascade
    const updatedRecordPageFieldsView = updatedViews.find(
      (view) => view.id === recordPageFieldsView.id,
    );

    jestExpectToBeDefined(updatedRecordPageFieldsView);
    expect(updatedRecordPageFieldsView.name).toBe(
      'Gadget For Cascade Record Page Fields',
    );
  });

  it('should not update views when only nameSingular/namePlural change without label change', async () => {
    const {
      data: {
        createOneObject: { id },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'widgetForNameOnlyCascade',
        namePlural: 'widgetsForNameOnlyCascade',
        labelSingular: 'Widget Name Only',
        labelPlural: 'Widgets Name Only',
        icon: 'IconList',
        isLabelSyncedWithName: false,
      },
    });

    createdObjectMetadataId = id;

    // Get initial views
    const { data: initialViewsData } = await findViews({
      objectMetadataId: id,
      gqlFields: VIEW_GQL_FIELDS_FOR_RENAME_TEST,
      expectToFail: false,
    });

    jestExpectToBeDefined(initialViewsData);

    const initialViews = initialViewsData.getViews as TestView[];

    const recordPageFieldsView = initialViews.find(
      (view) =>
        view.key === null &&
        view.name === 'Widget Name Only Record Page Fields',
    );

    jestExpectToBeDefined(recordPageFieldsView);

    // Rename only nameSingular/namePlural (labels stay the same)
    await updateOneObjectMetadata({
      expectToFail: false,
      gqlFields: 'id nameSingular namePlural labelSingular labelPlural',
      input: {
        idToUpdate: id,
        updatePayload: {
          nameSingular: 'gadgetForNameOnlyCascade',
          namePlural: 'gadgetsForNameOnlyCascade',
        },
      },
    });

    // Verify literal view name is unchanged (labels didn't change)
    const { data: updatedViewsData } = await findViews({
      objectMetadataId: id,
      gqlFields: VIEW_GQL_FIELDS_FOR_RENAME_TEST,
      expectToFail: false,
    });

    jestExpectToBeDefined(updatedViewsData);

    const updatedViews = updatedViewsData.getViews as TestView[];

    const updatedView = updatedViews.find(
      (view) => view.id === recordPageFieldsView.id,
    );

    jestExpectToBeDefined(updatedView);
    // Label didn't change, so the literal view name should stay the same
    expect(updatedView.name).toBe('Widget Name Only Record Page Fields');
  });
});
