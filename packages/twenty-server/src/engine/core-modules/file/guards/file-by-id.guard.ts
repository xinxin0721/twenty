import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';

import { fileFolderConfigs } from 'src/engine/core-modules/file/interfaces/file-folder.interface';

import { FileTokenJwtPayload } from 'src/engine/core-modules/auth/types/file-token-jwt-payload.type';
import {
  FileException,
  FileExceptionCode,
} from 'src/engine/core-modules/file/file.exception';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';

export const SUPPORTED_FILE_FOLDERS = [
  FileFolder.CorePicture,
  FileFolder.FilesField,
  FileFolder.Workflow,
  FileFolder.AgentChat,
  FileFolder.EmailAttachment,
  FileFolder.AppTarball,
] as const;

export type SupportedFileFolder = (typeof SUPPORTED_FILE_FOLDERS)[number];

@Injectable()
export class FileByIdGuard implements CanActivate {
  constructor(private readonly jwtWrapperService: JwtWrapperService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const fileId = request.params.id;
    const fileFolder = request.params.fileFolder as FileFolder;
    const fileToken = request.query.token;

    if (!this.isSupportedFileFolder(fileFolder)) {
      throw new FileException(
        'Invalid file folder',
        FileExceptionCode.INVALID_FILE_FOLDER,
      );
    }

    if (!fileToken) {
      throw new FileException(
        'Authentication is required.',
        FileExceptionCode.UNAUTHENTICATED,
      );
    }

    try {
      const payload = await this.jwtWrapperService.verifyJwtToken(fileToken, {
        ignoreExpiration: fileFolderConfigs[fileFolder].ignoreExpirationToken,
      });

      if (!payload.workspaceId) {
        throw new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        );
      }
    } catch (error) {
      if (error instanceof FileException) {
        throw error;
      }

      throw new FileException(
        'Authentication is required.',
        FileExceptionCode.UNAUTHENTICATED,
      );
    }

    const decodedPayload = this.jwtWrapperService.decode<FileTokenJwtPayload>(
      fileToken,
      {
        json: true,
      },
    );

    // token must carry a fileFolder claim matching the requested folder
    if (
      !decodedPayload.fileFolder ||
      decodedPayload.fileFolder !== fileFolder
    ) {
      throw new FileException(
        'Authentication is required.',
        FileExceptionCode.UNAUTHENTICATED,
      );
    }

    request.workspaceId = decodedPayload.workspaceId;

    // token fileId must match the requested fileId
    if (decodedPayload.fileId !== fileId) {
      throw new FileException(
        'Authentication is required.',
        FileExceptionCode.UNAUTHENTICATED,
      );
    }

    return true;
  }

  private isSupportedFileFolder(
    fileFolder: string,
  ): fileFolder is SupportedFileFolder {
    return SUPPORTED_FILE_FOLDERS.includes(fileFolder as SupportedFileFolder);
  }
}
