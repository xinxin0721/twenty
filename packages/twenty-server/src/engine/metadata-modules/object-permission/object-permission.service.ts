import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { fromCreateObjectPermissionInputToUniversalFlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/utils/from-create-object-permission-input-to-universal-flat-object-permission.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  type ObjectPermissionInput,
  type UpsertObjectPermissionsInput,
} from 'src/engine/metadata-modules/object-permission/dtos/upsert-object-permissions.input';
import { FieldPermissionService } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/metadata-modules/permissions/permissions.exception';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

@Injectable()
export class ObjectPermissionService {
  private readonly logger = new Logger(ObjectPermissionService.name);

  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly fieldPermissionService: FieldPermissionService,
    private readonly rowLevelPermissionPredicateService: RowLevelPermissionPredicateService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  public async upsertObjectPermissions({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: UpsertObjectPermissionsInput;
  }): Promise<FlatObjectPermission[]> {
    const { flatObjectPermissionMaps, flatRoleMaps, flatObjectMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatObjectPermissionMaps',
            'flatRoleMaps',
            'flatObjectMetadataMaps',
          ],
        },
      );

    const roleUniversalIdentifier =
      flatRoleMaps.universalIdentifierById[input.roleId];
    const flatRole = isDefined(roleUniversalIdentifier)
      ? flatRoleMaps.byUniversalIdentifier[roleUniversalIdentifier]
      : undefined;

    if (!isDefined(flatRole)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

    const currentObjectPermissionsForRole = Object.values(
      flatObjectPermissionMaps.byUniversalIdentifier,
    ).filter(
      (op): op is FlatObjectPermission =>
        isDefined(op) && op.roleUniversalIdentifier === roleUniversalIdentifier,
    );

    this.validateObjectPermissionsReadAndWriteConsistencyOrThrow({
      objectPermissions: input.objectPermissions,
      flatRole,
      currentObjectPermissionsForRole,
    });

    const flatApplication =
      await this.getFlatApplicationForWorkspace(workspaceId);

    const desiredByObjectMetadataId = new Map(
      input.objectPermissions.map((op) => [op.objectMetadataId, op]),
    );

    for (const desired of input.objectPermissions) {
      const objectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: desired.objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      });

      if (!isDefined(objectMetadata)) {
        throw new PermissionsException(
          'Object metadata id not found',
          PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
          {
            userFriendlyMessage: msg`The object you are trying to set permissions for could not be found. It may have been deleted.`,
          },
        );
      }

      if (objectMetadata.isSystem === true) {
        throw new PermissionsException(
          PermissionsExceptionMessage.CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT,
          PermissionsExceptionCode.CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT,
          {
            userFriendlyMessage: msg`You cannot set permissions on system objects as they are managed by the platform.`,
          },
        );
      }
    }

    const flatEntityToCreate: (UniversalFlatObjectPermission & {
      id: string;
    })[] = [];
    const flatEntityToUpdate: UniversalFlatObjectPermission[] = [];
    const flatEntityToDelete: UniversalFlatObjectPermission[] = [];

    const currentByObjectMetadataId = new Map(
      currentObjectPermissionsForRole.map((op) => [op.objectMetadataId, op]),
    );

    for (const desired of input.objectPermissions) {
      const current = currentByObjectMetadataId.get(desired.objectMetadataId);

      if (!isDefined(current)) {
        flatEntityToCreate.push(
          fromCreateObjectPermissionInputToUniversalFlatObjectPermission({
            createObjectPermissionInput: {
              roleId: input.roleId,
              objectMetadataId: desired.objectMetadataId,
              canReadObjectRecords: desired.canReadObjectRecords,
              canUpdateObjectRecords: desired.canUpdateObjectRecords,
              canSoftDeleteObjectRecords: desired.canSoftDeleteObjectRecords,
              canDestroyObjectRecords: desired.canDestroyObjectRecords,
            },
            flatApplication,
            flatRoleMaps,
            flatObjectMetadataMaps,
          }),
        );
      } else {
        const effectiveCanRead =
          desired.canReadObjectRecords !== undefined
            ? desired.canReadObjectRecords
            : current.canReadObjectRecords;
        const effectiveCanUpdate =
          desired.canUpdateObjectRecords !== undefined
            ? desired.canUpdateObjectRecords
            : current.canUpdateObjectRecords;
        const effectiveCanSoftDelete =
          desired.canSoftDeleteObjectRecords !== undefined
            ? desired.canSoftDeleteObjectRecords
            : current.canSoftDeleteObjectRecords;
        const effectiveCanDestroy =
          desired.canDestroyObjectRecords !== undefined
            ? desired.canDestroyObjectRecords
            : current.canDestroyObjectRecords;

        const canChanged =
          effectiveCanRead !== current.canReadObjectRecords ||
          effectiveCanUpdate !== current.canUpdateObjectRecords ||
          effectiveCanSoftDelete !== current.canSoftDeleteObjectRecords ||
          effectiveCanDestroy !== current.canDestroyObjectRecords;

        if (canChanged) {
          const now = new Date().toISOString();
          flatEntityToUpdate.push({
            universalIdentifier: current.universalIdentifier,
            applicationUniversalIdentifier:
              current.applicationUniversalIdentifier,
            roleUniversalIdentifier: current.roleUniversalIdentifier,
            objectMetadataUniversalIdentifier:
              current.objectMetadataUniversalIdentifier,
            canReadObjectRecords: effectiveCanRead,
            canUpdateObjectRecords: effectiveCanUpdate,
            canSoftDeleteObjectRecords: effectiveCanSoftDelete,
            canDestroyObjectRecords: effectiveCanDestroy,
            createdAt: current.createdAt,
            updatedAt: now,
          });
        }
      }
    }

    for (const current of currentObjectPermissionsForRole) {
      if (!desiredByObjectMetadataId.has(current.objectMetadataId)) {
        flatEntityToDelete.push({
          universalIdentifier: current.universalIdentifier,
          applicationUniversalIdentifier:
            current.applicationUniversalIdentifier,
          roleUniversalIdentifier: current.roleUniversalIdentifier,
          objectMetadataUniversalIdentifier:
            current.objectMetadataUniversalIdentifier,
          canReadObjectRecords: current.canReadObjectRecords,
          canUpdateObjectRecords: current.canUpdateObjectRecords,
          canSoftDeleteObjectRecords: current.canSoftDeleteObjectRecords,
          canDestroyObjectRecords: current.canDestroyObjectRecords,
          createdAt: current.createdAt,
          updatedAt: current.updatedAt,
        });
      }
    }

    if (
      flatEntityToCreate.length === 0 &&
      flatEntityToUpdate.length === 0 &&
      flatEntityToDelete.length === 0
    ) {
      const unchanged = currentObjectPermissionsForRole.filter((op) =>
        desiredByObjectMetadataId.has(op.objectMetadataId),
      );
      return unchanged;
    }

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            objectPermission: {
              flatEntityToCreate,
              flatEntityToUpdate,
              flatEntityToDelete,
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier: flatApplication.universalIdentifier,
        },
      );

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Validation errors occurred while upserting object permissions',
      );
    }

    const { flatObjectPermissionMaps: freshFlatObjectPermissionMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectPermissionMaps'],
        },
      );

    const resultObjectPermissions = Object.values(
      freshFlatObjectPermissionMaps.byUniversalIdentifier,
    ).filter(
      (op): op is FlatObjectPermission =>
        isDefined(op) && op.roleUniversalIdentifier === roleUniversalIdentifier,
    );

    const desiredObjectMetadataIds = new Set(
      input.objectPermissions.map((op) => op.objectMetadataId),
    );
    const filtered = resultObjectPermissions.filter((op) =>
      desiredObjectMetadataIds.has(op.objectMetadataId),
    );

    await this.cleanupSubPermissionsForInvisibleObjects({
      workspaceId,
      roleId: input.roleId,
      flatRole,
      objectPermissions: filtered,
    });

    return filtered;
  }

  private validateObjectPermissionsReadAndWriteConsistencyOrThrow({
    objectPermissions: newObjectPermissions,
    flatRole,
    currentObjectPermissionsForRole,
  }: {
    objectPermissions: ObjectPermissionInput[];
    flatRole: Pick<
      FlatRole,
      | 'canReadAllObjectRecords'
      | 'canUpdateAllObjectRecords'
      | 'canSoftDeleteAllObjectRecords'
      | 'canDestroyAllObjectRecords'
    >;
    currentObjectPermissionsForRole: FlatObjectPermission[];
  }): void {
    for (const newObjectPermission of newObjectPermissions) {
      const existingObjectRecordPermission =
        currentObjectPermissionsForRole.find(
          (objectPermission) =>
            objectPermission.objectMetadataId ===
            newObjectPermission.objectMetadataId,
        );

      const resolvedCanRead =
        newObjectPermission.canReadObjectRecords !== undefined
          ? newObjectPermission.canReadObjectRecords
          : existingObjectRecordPermission?.canReadObjectRecords;
      const hasReadPermissionAfterUpdate =
        resolvedCanRead ?? flatRole.canReadAllObjectRecords;

      if (hasReadPermissionAfterUpdate === false) {
        const resolvedCanUpdate =
          newObjectPermission.canUpdateObjectRecords !== undefined
            ? newObjectPermission.canUpdateObjectRecords
            : existingObjectRecordPermission?.canUpdateObjectRecords;
        const hasUpdatePermissionAfterUpdate =
          resolvedCanUpdate ?? flatRole.canUpdateAllObjectRecords;

        const resolvedCanSoftDelete =
          newObjectPermission.canSoftDeleteObjectRecords !== undefined
            ? newObjectPermission.canSoftDeleteObjectRecords
            : existingObjectRecordPermission?.canSoftDeleteObjectRecords;
        const hasSoftDeletePermissionAfterUpdate =
          resolvedCanSoftDelete ?? flatRole.canSoftDeleteAllObjectRecords;

        const resolvedCanDestroy =
          newObjectPermission.canDestroyObjectRecords !== undefined
            ? newObjectPermission.canDestroyObjectRecords
            : existingObjectRecordPermission?.canDestroyObjectRecords;
        const hasDestroyPermissionAfterUpdate =
          resolvedCanDestroy ?? flatRole.canDestroyAllObjectRecords;

        if (
          hasUpdatePermissionAfterUpdate ||
          hasSoftDeletePermissionAfterUpdate ||
          hasDestroyPermissionAfterUpdate
        ) {
          throw new PermissionsException(
            PermissionsExceptionMessage.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
            PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
            {
              userFriendlyMessage: msg`You cannot grant edit permissions without also granting read permissions. Please enable read access first.`,
            },
          );
        }
      }
    }
  }

  private async getFlatApplicationForWorkspace(workspaceId: string) {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    return workspaceCustomFlatApplication;
  }

  private async cleanupSubPermissionsForInvisibleObjects({
    workspaceId,
    roleId,
    flatRole,
    objectPermissions,
  }: {
    workspaceId: string;
    roleId: string;
    flatRole: Pick<FlatRole, 'canReadAllObjectRecords'>;
    objectPermissions: FlatObjectPermission[];
  }): Promise<void> {
    const invisibleObjectMetadataIds = objectPermissions
      .filter((op) => {
        const effectiveCanRead =
          op.canReadObjectRecords ?? flatRole.canReadAllObjectRecords;

        return effectiveCanRead === false;
      })
      .map((op) => op.objectMetadataId);

    if (invisibleObjectMetadataIds.length === 0) {
      return;
    }

    const invisibleObjectMetadataIdSet = new Set(invisibleObjectMetadataIds);

    await this.cleanupFieldPermissionsForObjects({
      workspaceId,
      roleId,
      objectMetadataIds: invisibleObjectMetadataIdSet,
    });

    await this.cleanupRowLevelPermissionsForObjects({
      workspaceId,
      roleId,
      objectMetadataIds: invisibleObjectMetadataIds,
    });
  }

  private async cleanupFieldPermissionsForObjects({
    workspaceId,
    roleId,
    objectMetadataIds,
  }: {
    workspaceId: string;
    roleId: string;
    objectMetadataIds: Set<string>;
  }): Promise<void> {
    const { flatRoleMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    const roleUniversalIdentifier =
      flatRoleMaps.universalIdentifierById[roleId];

    const { flatFieldPermissionMaps } =
      (await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldPermissionMaps',
      ] as unknown as Parameters<
        WorkspaceCacheService['getOrRecompute']
      >[1])) as unknown as {
        flatFieldPermissionMaps: {
          byUniversalIdentifier: Record<
            string,
            FlatFieldPermission | undefined
          >;
        };
      };

    const fieldPermissionsToCleanup = Object.values(
      flatFieldPermissionMaps.byUniversalIdentifier,
    ).filter(
      (fp): fp is FlatFieldPermission =>
        isDefined(fp) &&
        fp.roleUniversalIdentifier === roleUniversalIdentifier &&
        objectMetadataIds.has(fp.objectMetadataId),
    );

    if (fieldPermissionsToCleanup.length === 0) {
      return;
    }

    await this.fieldPermissionService.upsertFieldPermissions({
      workspaceId,
      input: {
        roleId,
        fieldPermissions: fieldPermissionsToCleanup.map((fp) => ({
          objectMetadataId: fp.objectMetadataId,
          fieldMetadataId: fp.fieldMetadataId,
          canReadFieldValue: null,
          canUpdateFieldValue: null,
        })),
      },
    });
  }

  private async cleanupRowLevelPermissionsForObjects({
    workspaceId,
    roleId,
    objectMetadataIds,
  }: {
    workspaceId: string;
    roleId: string;
    objectMetadataIds: string[];
  }): Promise<void> {
    for (const objectMetadataId of objectMetadataIds) {
      const existingPredicates =
        await this.rowLevelPermissionPredicateService.findByRoleAndObject(
          workspaceId,
          roleId,
          objectMetadataId,
        );

      if (existingPredicates.length === 0) {
        continue;
      }

      try {
        await this.rowLevelPermissionPredicateService.upsertRowLevelPermissionPredicates(
          {
            workspaceId,
            input: {
              roleId,
              objectMetadataId,
              predicates: [],
              predicateGroups: [],
            },
          },
        );
      } catch (error) {
        this.logger.warn(
          `Failed to cleanup row level permissions for role ${roleId} on object ${objectMetadataId}: ${error}`,
        );
      }
    }
  }
}
