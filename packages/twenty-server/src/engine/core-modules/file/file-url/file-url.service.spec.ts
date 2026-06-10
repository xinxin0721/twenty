import { Test, type TestingModule } from '@nestjs/testing';

import { FileFolder } from 'twenty-shared/types';

import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

import { FileUrlService } from './file-url.service';

describe('FileUrlService', () => {
  let service: FileUrlService;
  let jwtWrapperService: {
    signAsyncOrThrow: jest.Mock;
  };
  let twentyConfigService: {
    get: jest.Mock;
  };

  const WORKSPACE_ID = 'workspace-id-1';
  const FILE_ID = 'file-id-123';
  const SIGNED_TOKEN = 'signed-jwt-token';
  const SERVER_URL = 'https://app.example.com';

  beforeEach(async () => {
    jwtWrapperService = {
      signAsyncOrThrow: jest.fn().mockResolvedValue(SIGNED_TOKEN),
    };

    twentyConfigService = {
      get: jest.fn((key: string) => {
        if (key === 'FILE_TOKEN_EXPIRES_IN') {
          return '1d';
        }
        if (key === 'SERVER_URL') {
          return SERVER_URL;
        }

        return undefined;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileUrlService,
        { provide: JwtWrapperService, useValue: jwtWrapperService },
        { provide: TwentyConfigService, useValue: twentyConfigService },
      ],
    }).compile();

    service = module.get<FileUrlService>(FileUrlService);
  });

  describe('signFileByIdUrl', () => {
    it('should include fileFolder in the JWT payload', async () => {
      await service.signFileByIdUrl({
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
        fileFolder: FileFolder.FilesField,
      });

      expect(jwtWrapperService.signAsyncOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: WORKSPACE_ID,
          fileId: FILE_ID,
          fileFolder: FileFolder.FilesField,
          sub: WORKSPACE_ID,
          type: JwtTokenTypeEnum.FILE,
        }),
        { expiresIn: '1d' },
      );
    });

    it('should include fileFolder for CorePicture folder', async () => {
      await service.signFileByIdUrl({
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
        fileFolder: FileFolder.CorePicture,
      });

      expect(jwtWrapperService.signAsyncOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          fileFolder: FileFolder.CorePicture,
        }),
        expect.any(Object),
      );
    });

    it('should include fileFolder for Workflow folder', async () => {
      await service.signFileByIdUrl({
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
        fileFolder: FileFolder.Workflow,
      });

      expect(jwtWrapperService.signAsyncOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          fileFolder: FileFolder.Workflow,
        }),
        expect.any(Object),
      );
    });

    it('should include fileFolder for EmailAttachment folder', async () => {
      await service.signFileByIdUrl({
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
        fileFolder: FileFolder.EmailAttachment,
      });

      expect(jwtWrapperService.signAsyncOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          fileFolder: FileFolder.EmailAttachment,
        }),
        expect.any(Object),
      );
    });

    it('should return URL with fileFolder and fileId in the path', async () => {
      const url = await service.signFileByIdUrl({
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
        fileFolder: FileFolder.FilesField,
      });

      expect(url).toBe(
        `${SERVER_URL}/file/${FileFolder.FilesField}/${FILE_ID}?token=${SIGNED_TOKEN}`,
      );
    });
  });

  describe('signWorkspaceLogoUrl', () => {
    it('should return null when workspace has no logoFileId', async () => {
      const result = await service.signWorkspaceLogoUrl({
        id: WORKSPACE_ID,
        logoFileId: null,
        // oxlint-disable-next-line typescript/no-explicit-any
      } as any);

      expect(result).toBeNull();
      expect(jwtWrapperService.signAsyncOrThrow).not.toHaveBeenCalled();
    });

    it('should sign with CorePicture fileFolder for workspace logo', async () => {
      await service.signWorkspaceLogoUrl({
        id: WORKSPACE_ID,
        logoFileId: FILE_ID,
        // oxlint-disable-next-line typescript/no-explicit-any
      } as any);

      expect(jwtWrapperService.signAsyncOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({
          fileId: FILE_ID,
          workspaceId: WORKSPACE_ID,
          fileFolder: FileFolder.CorePicture,
        }),
        expect.any(Object),
      );
    });
  });

  describe('getLegacyWorkspaceMemberAvatarUrl', () => {
    it('should return URL without token', () => {
      const url = service.getLegacyWorkspaceMemberAvatarUrl({
        fileId: FILE_ID,
        fileFolder: FileFolder.CorePicture,
      });

      expect(url).toBe(
        `${SERVER_URL}/file/${FileFolder.CorePicture}/${FILE_ID}`,
      );
      expect(jwtWrapperService.signAsyncOrThrow).not.toHaveBeenCalled();
    });
  });
});
