import { findManyFieldsMetadata } from 'test/integration/metadata/suites/field-metadata/utils/find-many-fields-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { capitalize } from 'twenty-shared/utils';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

describe('Rename an object with a regular relation should update related field labels', () => {
  let objectAId: string;
  let objectBId: string;

  beforeEach(async () => {
    const {
      data: {
        createOneObject: { id: aId },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'invoiceForRelRename',
        namePlural: 'invoicesForRelRename',
        labelSingular: 'Invoice For Rel Rename',
        labelPlural: 'Invoices For Rel Rename',
        icon: 'IconInvoice',
      },
    });

    objectAId = aId;

    const {
      data: {
        createOneObject: { id: bId },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'vendorForRelRename',
        namePlural: 'vendorsForRelRename',
        labelSingular: 'Vendor For Rel Rename',
        labelPlural: 'Vendors For Rel Rename',
        icon: 'IconVendor',
      },
    });

    objectBId = bId;
  });

  afterEach(async () => {
    for (const objectId of [objectAId, objectBId]) {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: objectId },
      });
    }
  });

  it('should update the target relation field label when renaming the source object', async () => {
    const sourceLabel = capitalize('invoiceForRelRename');
    const relationField = await createRelationBetweenObjects({
      objectMetadataId: objectBId,
      targetObjectMetadataId: objectAId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.ONE_TO_MANY,
      name: 'invoicesForRelRename',
      label: 'Invoices For Rel Rename',
      targetFieldLabel: sourceLabel,
      targetFieldIcon: 'IconInvoice',
    });

    const targetFieldId = relationField.relation.targetFieldMetadata.id;

    // Verify initial label
    const { fields: fieldsBefore } = await findManyFieldsMetadata({
      gqlFields: `id name label`,
      input: {
        filter: { id: { eq: targetFieldId } },
        paging: { first: 1 },
      },
      expectToFail: false,
    });

    expect(fieldsBefore[0]?.node.label).toBe(sourceLabel);

    // Rename object A
    const newNameSingular = 'billForRelRename';
    const newNamePlural = 'billsForRelRename';

    await updateOneObjectMetadata({
      expectToFail: false,
      gqlFields: `nameSingular namePlural`,
      input: {
        idToUpdate: objectAId,
        updatePayload: {
          nameSingular: newNameSingular,
          namePlural: newNamePlural,
          labelSingular: 'Bill For Rel Rename',
          labelPlural: 'Bills For Rel Rename',
        },
      },
    });

    // Verify the target relation field label updated
    const { fields: fieldsAfter } = await findManyFieldsMetadata({
      gqlFields: `id name label`,
      input: {
        filter: { id: { eq: targetFieldId } },
        paging: { first: 1 },
      },
      expectToFail: false,
    });

    expect(fieldsAfter[0]?.node.label).toBe(capitalize(newNameSingular));
  });

  it('should not update the target relation field label when it was customized by the user', async () => {
    const customLabel = 'My Custom Label';
    const relationField = await createRelationBetweenObjects({
      objectMetadataId: objectBId,
      targetObjectMetadataId: objectAId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.ONE_TO_MANY,
      name: 'invoicesForRelRename',
      label: 'Invoices For Rel Rename',
      targetFieldLabel: customLabel,
      targetFieldIcon: 'IconInvoice',
    });

    const targetFieldId = relationField.relation.targetFieldMetadata.id;

    // Rename object A
    await updateOneObjectMetadata({
      expectToFail: false,
      gqlFields: `nameSingular namePlural`,
      input: {
        idToUpdate: objectAId,
        updatePayload: {
          nameSingular: 'billForRelRename',
          namePlural: 'billsForRelRename',
          labelSingular: 'Bill For Rel Rename',
          labelPlural: 'Bills For Rel Rename',
        },
      },
    });

    // Verify the custom label was NOT changed
    const { fields: fieldsAfter } = await findManyFieldsMetadata({
      gqlFields: `id name label`,
      input: {
        filter: { id: { eq: targetFieldId } },
        paging: { first: 1 },
      },
      expectToFail: false,
    });

    expect(fieldsAfter[0]?.node.label).toBe(customLabel);
  });
});
