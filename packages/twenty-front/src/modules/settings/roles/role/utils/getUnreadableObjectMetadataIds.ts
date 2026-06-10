import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';

// Compute which objects are effectively unreadable for a given role,
// considering both the global canReadAllObjectRecords flag and per-object overrides.
export const getUnreadableObjectMetadataIds = (
  role: Pick<RoleWithPartialMembers, 'canReadAllObjectRecords' | 'objectPermissions'>,
): Set<string> => {
  const unreadableObjectMetadataIds = new Set<string>();

  const objectPermissionsByObjectMetadataId = new Map(
    (role.objectPermissions ?? []).map((op) => [op.objectMetadataId, op]),
  );

  for (const [objectMetadataId, objectPermission] of objectPermissionsByObjectMetadataId) {
    const effectiveCanRead = isDefined(objectPermission.canReadObjectRecords)
      ? objectPermission.canReadObjectRecords
      : role.canReadAllObjectRecords;

    if (effectiveCanRead === false) {
      unreadableObjectMetadataIds.add(objectMetadataId);
    }
  }

  return unreadableObjectMetadataIds;
};
