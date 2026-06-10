import { FieldMetadataType, type FromTo } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { computeUpdatedRelationFieldLabel } from 'src/engine/metadata-modules/flat-object-metadata/utils/rename-related-morph-field-on-object-names-update.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

type RenameRelatedRelationFieldOnObjectNamesUpdateArgs = FromTo<
  FlatObjectMetadata,
  'flatObjectMetadata'
> &
  Pick<AllFlatEntityMaps, 'flatFieldMetadataMaps'>;

export const renameRelatedRelationFieldOnObjectNamesUpdate = ({
  fromFlatObjectMetadata,
  toFlatObjectMetadata,
  flatFieldMetadataMaps,
}: RenameRelatedRelationFieldOnObjectNamesUpdateArgs): UniversalFlatFieldMetadata[] => {
  const objectFlatFieldMetadatas =
    findManyFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityMaps: flatFieldMetadataMaps,
      flatEntityIds: fromFlatObjectMetadata.fieldIds,
    });

  const relationFlatFieldMetadatasToUpdate: UniversalFlatFieldMetadata[] = [];

  for (const flatFieldMetadata of objectFlatFieldMetadatas) {
    if (
      !isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.RELATION)
    ) {
      continue;
    }

    const targetFlatFieldMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: flatFieldMetadata.relationTargetFieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (
      !isFlatFieldMetadataOfType(
        targetFlatFieldMetadata,
        FieldMetadataType.RELATION,
      )
    ) {
      continue;
    }

    const newLabel = computeUpdatedRelationFieldLabel({
      currentLabel: targetFlatFieldMetadata.label,
      isLabelSyncedWithName: targetFlatFieldMetadata.isLabelSyncedWithName,
      fromNameSingular: fromFlatObjectMetadata.nameSingular,
      toNameSingular: toFlatObjectMetadata.nameSingular,
    });

    if (newLabel !== targetFlatFieldMetadata.label) {
      relationFlatFieldMetadatasToUpdate.push({
        ...targetFlatFieldMetadata,
        label: newLabel,
      });
    }
  }

  return relationFlatFieldMetadatasToUpdate;
};
