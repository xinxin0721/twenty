import { type ExecutionContext } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';

import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';

import { FileByIdGuard } from '../file-by-id.guard';

const VALID_FILE_ID = '550e8400-e29b-41d4-a716-446655440000';
const VALID_WORKSPACE_ID = 'workspace-abc-123';
const VALID_TOKEN = 'valid.jwt.token';

const createMockExecutionContext = ({
  fileId = VALID_FILE_ID,
  fileFolder = FileFolder.FilesField as string,
  token = VALID_TOKEN as string | undefined,
} = {}): ExecutionContext => {
  const request = {
    params: { id: fileId, fileFolder },
    query: { token },
  };

  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
};

describe('FileByIdGuard', () => {
  let guard: FileByIdGuard;
  let jwtWrapperService: jest.Mocked<
    Pick<JwtWrapperService, 'verifyJwtToken' | 'decode'>
  >;

  beforeEach(() => {
    jwtWrapperService = {
      verifyJwtToken: jest.fn(),
      decode: jest.fn(),
    };

    guard = new FileByIdGuard(
      jwtWrapperService as unknown as JwtWrapperService,
    );
  });

  const setupValidToken = ({
    fileId = VALID_FILE_ID,
    workspaceId = VALID_WORKSPACE_ID,
    fileFolder = FileFolder.FilesField as string,
  } = {}) => {
    jwtWrapperService.verifyJwtToken.mockResolvedValue({ workspaceId });
    jwtWrapperService.decode.mockReturnValue({
      workspaceId,
      fileId,
      fileFolder,
      sub: workspaceId,
      type: 'FILE',
    });
  };

  it('should allow when fileId, workspaceId, and fileFolder all match', async () => {
    setupValidToken();

    const context = createMockExecutionContext();

    expect(await guard.canActivate(context)).toBe(true);
  });

  it('should inject workspaceId into the request', async () => {
    setupValidToken();

    const context = createMockExecutionContext();

    await guard.canActivate(context);

    const request = context.switchToHttp().getRequest();

    expect(request.workspaceId).toBe(VALID_WORKSPACE_ID);
  });

  it('should reject when token is missing', async () => {
    const context = createMockExecutionContext({ token: undefined });

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject when fileFolder is not in the supported list', async () => {
    const context = createMockExecutionContext({
      fileFolder: 'unsupported-folder',
    });

    expect(await guard.canActivate(context)).toBe(false);
    expect(jwtWrapperService.verifyJwtToken).not.toHaveBeenCalled();
  });

  it('should reject when JWT verification throws', async () => {
    jwtWrapperService.verifyJwtToken.mockRejectedValue(
      new Error('invalid signature'),
    );

    const context = createMockExecutionContext();

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject when payload has no workspaceId', async () => {
    jwtWrapperService.verifyJwtToken.mockResolvedValue({
      workspaceId: undefined,
    });

    const context = createMockExecutionContext();

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject when token fileId does not match URL fileId', async () => {
    setupValidToken({ fileId: 'different-file-id' });

    const context = createMockExecutionContext();

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject when token fileFolder does not match URL fileFolder (cross-folder access)', async () => {
    setupValidToken({ fileFolder: FileFolder.CorePicture });

    const context = createMockExecutionContext({
      fileFolder: FileFolder.FilesField,
    });

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject when token has no fileFolder (legacy token)', async () => {
    jwtWrapperService.verifyJwtToken.mockResolvedValue({
      workspaceId: VALID_WORKSPACE_ID,
    });
    jwtWrapperService.decode.mockReturnValue({
      workspaceId: VALID_WORKSPACE_ID,
      fileId: VALID_FILE_ID,
      sub: VALID_WORKSPACE_ID,
      type: 'FILE',
    });

    const context = createMockExecutionContext();

    expect(await guard.canActivate(context)).toBe(false);
  });

  it('should reject expired token for private folders (ignoreExpirationToken=false)', async () => {
    jwtWrapperService.verifyJwtToken.mockRejectedValue(
      new Error('jwt expired'),
    );

    const context = createMockExecutionContext({
      fileFolder: FileFolder.FilesField,
    });

    expect(await guard.canActivate(context)).toBe(false);

    expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(
      VALID_TOKEN,
      { ignoreExpiration: false },
    );
  });

  it('should allow expired token for CorePicture (ignoreExpirationToken=true)', async () => {
    setupValidToken({ fileFolder: FileFolder.CorePicture });

    const context = createMockExecutionContext({
      fileFolder: FileFolder.CorePicture,
    });

    expect(await guard.canActivate(context)).toBe(true);

    expect(jwtWrapperService.verifyJwtToken).toHaveBeenCalledWith(
      VALID_TOKEN,
      { ignoreExpiration: true },
    );
  });

  it('should reject a workflow token used to access email-attachment folder', async () => {
    setupValidToken({ fileFolder: FileFolder.Workflow });

    const context = createMockExecutionContext({
      fileFolder: FileFolder.EmailAttachment,
    });

    expect(await guard.canActivate(context)).toBe(false);
  });

  it.each([
    FileFolder.CorePicture,
    FileFolder.FilesField,
    FileFolder.Workflow,
    FileFolder.AgentChat,
    FileFolder.EmailAttachment,
    FileFolder.AppTarball,
  ])('should allow access for supported folder: %s', async (folder) => {
    setupValidToken({ fileFolder: folder });

    const context = createMockExecutionContext({ fileFolder: folder });

    expect(await guard.canActivate(context)).toBe(true);
  });
});
