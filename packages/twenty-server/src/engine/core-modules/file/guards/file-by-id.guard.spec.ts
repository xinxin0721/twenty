import { type ExecutionContext } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';

import {
  FileException,
  FileExceptionCode,
} from 'src/engine/core-modules/file/file.exception';
import {
  FileByIdGuard,
  SUPPORTED_FILE_FOLDERS,
} from 'src/engine/core-modules/file/guards/file-by-id.guard';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';

const buildMockContext = ({
  params,
  query,
}: {
  params: { fileFolder: string; id: string };
  query: { token?: string };
}): ExecutionContext => {
  const request = {
    params,
    query,
    workspaceId: undefined as string | undefined,
  };

  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => ({}),
      getNext: () => ({}),
    }),
  } as unknown as ExecutionContext;
};

describe('FileByIdGuard', () => {
  let guard: FileByIdGuard;
  let jwtWrapperService: {
    verifyJwtToken: jest.Mock;
    decode: jest.Mock;
  };

  const WORKSPACE_ID = 'workspace-id-1';
  const FILE_ID = 'file-id-123';
  const TOKEN = 'fake-jwt-token';

  beforeEach(() => {
    jwtWrapperService = {
      verifyJwtToken: jest.fn().mockResolvedValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        type: 'FILE',
      }),
      decode: jest.fn().mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.FilesField,
        type: 'FILE',
      }),
    };

    guard = new FileByIdGuard(
      jwtWrapperService as unknown as JwtWrapperService,
    );
  });

  describe('valid requests', () => {
    it('should allow when fileId, fileFolder, and workspaceId all match', async () => {
      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(TOKEN, {
        ignoreExpiration: false,
      });
    });

    it('should set request.workspaceId from token payload', async () => {
      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await guard.canActivate(context);

      const request = context.switchToHttp().getRequest();

      expect(request.workspaceId).toBe(WORKSPACE_ID);
    });

    it('should use ignoreExpiration=true for CorePicture folder', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.CorePicture,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.CorePicture, id: FILE_ID },
        query: { token: TOKEN },
      });

      await guard.canActivate(context);

      expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(TOKEN, {
        ignoreExpiration: true,
      });
    });
  });

  describe('unsupported file folder', () => {
    it('should throw INVALID_FILE_FOLDER for unsupported folders', async () => {
      const context = buildMockContext({
        params: { fileFolder: FileFolder.PublicAsset, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Invalid file folder',
          FileExceptionCode.INVALID_FILE_FOLDER,
        ),
      );
    });

    it('should throw INVALID_FILE_FOLDER for unknown folder names', async () => {
      const context = buildMockContext({
        params: { fileFolder: 'totally-made-up', id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Invalid file folder',
          FileExceptionCode.INVALID_FILE_FOLDER,
        ),
      );
    });
  });

  describe('missing or invalid token', () => {
    it('should throw UNAUTHENTICATED when token is missing', async () => {
      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: {},
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should throw UNAUTHENTICATED when token verification fails', async () => {
      jwtWrapperService.verifyJwtToken.mockRejectedValue(
        new Error('invalid signature'),
      );

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should throw UNAUTHENTICATED when token has no workspaceId', async () => {
      jwtWrapperService.verifyJwtToken.mockResolvedValue({
        fileId: FILE_ID,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });
  });

  describe('expired token', () => {
    it('should reject expired token for private file folders (Workflow)', async () => {
      jwtWrapperService.verifyJwtToken.mockRejectedValue(
        new Error('Token has expired.'),
      );
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.Workflow,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.Workflow, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );

      expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(TOKEN, {
        ignoreExpiration: false,
      });
    });

    it('should reject expired token for FilesField folder', async () => {
      jwtWrapperService.verifyJwtToken.mockRejectedValue(
        new Error('Token has expired.'),
      );

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(FileException);
    });

    it('should reject expired token for EmailAttachment folder', async () => {
      jwtWrapperService.verifyJwtToken.mockRejectedValue(
        new Error('Token has expired.'),
      );
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.EmailAttachment,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.EmailAttachment, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(FileException);
    });

    it('should allow expired token for CorePicture folder (ignoreExpirationToken)', async () => {
      // CorePicture has ignoreExpirationToken: true, so expired tokens pass verification
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.CorePicture,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.CorePicture, id: FILE_ID },
        query: { token: TOKEN },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(TOKEN, {
        ignoreExpiration: true,
      });
    });
  });

  describe('fileFolder mismatch — cross-folder token reuse', () => {
    it('should reject when token was issued for CorePicture but URL targets FilesField', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.CorePicture,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should reject when token was issued for FilesField but URL targets Workflow', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.FilesField,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.Workflow, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should reject when token was issued for Workflow but URL targets EmailAttachment', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.Workflow,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.EmailAttachment, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should reject when token was issued for EmailAttachment but URL targets AgentChat', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        fileFolder: FileFolder.EmailAttachment,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.AgentChat, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });
  });

  describe('fileId mismatch', () => {
    it('should reject when token fileId does not match URL fileId', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: 'different-file-id',
        fileFolder: FileFolder.FilesField,
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });
  });

  describe('legacy tokens without fileFolder claim', () => {
    it('should reject legacy tokens that have no fileFolder field', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        // no fileFolder — old token format
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.FilesField, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });

    it('should reject legacy tokens even for CorePicture folder', async () => {
      jwtWrapperService.decode.mockReturnValue({
        workspaceId: WORKSPACE_ID,
        fileId: FILE_ID,
        // no fileFolder — old token format
        type: 'FILE',
      });

      const context = buildMockContext({
        params: { fileFolder: FileFolder.CorePicture, id: FILE_ID },
        query: { token: TOKEN },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new FileException(
          'Authentication is required.',
          FileExceptionCode.UNAUTHENTICATED,
        ),
      );
    });
  });

  describe('public asset paths are unaffected', () => {
    it('PublicAsset folder is not in SUPPORTED_FILE_FOLDERS and is served by a separate endpoint', () => {
      // The public-assets endpoint uses PublicEndpointGuard, not FileByIdGuard.
      // Verify PublicAsset is not in the supported list.
      expect(SUPPORTED_FILE_FOLDERS).not.toContain(FileFolder.PublicAsset);
    });
  });
});
