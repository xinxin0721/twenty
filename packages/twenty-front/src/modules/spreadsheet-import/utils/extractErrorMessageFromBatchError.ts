import { CombinedGraphQLErrors } from '@apollo/client/errors';

export const extractErrorMessageFromBatchError = (
  error: unknown,
): string => {
  if (CombinedGraphQLErrors.is(error)) {
    const firstError = error.errors?.[0];

    if (firstError) {
      const userFriendlyMessage =
        firstError.extensions?.['userFriendlyMessage'];

      if (typeof userFriendlyMessage === 'string') {
        return userFriendlyMessage;
      }

      if (firstError.message) {
        return firstError.message;
      }
    }

    return error.message || 'Unknown error';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};
