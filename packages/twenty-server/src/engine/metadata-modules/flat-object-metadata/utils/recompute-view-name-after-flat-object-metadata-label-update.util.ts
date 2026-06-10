import { type FromTo } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';

const VIEW_NAME_TEMPLATE_PLACEHOLDER = '{objectLabelPlural}';

type RecomputeViewNameAfterFlatObjectMetadataLabelUpdateArgs = FromTo<
  FlatObjectMetadata,
  'flatObjectMetadata'
> &
  Pick<AllFlatEntityMaps, 'flatViewMaps'>;

export const recomputeViewNameAfterFlatObjectMetadataLabelUpdate = ({
  fromFlatObjectMetadata,
  toFlatObjectMetadata,
  flatViewMaps,
}: RecomputeViewNameAfterFlatObjectMetadataLabelUpdateArgs): UniversalFlatView[] => {
  const allViews = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: fromFlatObjectMetadata.viewIds,
    flatEntityMaps: flatViewMaps,
  });

  // Template views resolve {objectLabelPlural} dynamically at read time,
  // so only literal-named views need explicit name updates.
  const literalNamedViews = allViews.filter(
    (view) =>
      view.deletedAt === null &&
      !view.name.includes(VIEW_NAME_TEMPLATE_PLACEHOLDER),
  );

  if (literalNamedViews.length === 0) {
    return [];
  }

  const labelSingularChanged =
    fromFlatObjectMetadata.labelSingular !== toFlatObjectMetadata.labelSingular;
  const labelPluralChanged =
    fromFlatObjectMetadata.labelPlural !== toFlatObjectMetadata.labelPlural;

  if (!labelSingularChanged && !labelPluralChanged) {
    return [];
  }

  return literalNamedViews
    .map((view) => {
      let updatedName = view.name;

      // Replace old labelSingular occurrences (e.g. "Listing Record Page Fields" → "Property Record Page Fields")
      if (labelSingularChanged) {
        updatedName = updatedName
          .split(fromFlatObjectMetadata.labelSingular)
          .join(toFlatObjectMetadata.labelSingular);
      }

      // Replace old labelPlural occurrences
      if (labelPluralChanged) {
        updatedName = updatedName
          .split(fromFlatObjectMetadata.labelPlural)
          .join(toFlatObjectMetadata.labelPlural);
      }

      if (updatedName === view.name) {
        return null;
      }

      return {
        ...view,
        name: updatedName,
      } as UniversalFlatView;
    })
    .filter((view): view is UniversalFlatView => view !== null);
};
