import { IDENTIFIER_MAX_CHAR_LENGTH } from '@/metadata/constants/identifier-max-char-length.constant';
import { RESERVED_METADATA_NAME_KEYWORDS } from '@/metadata/constants/reserved-metadata-name-keywords.constant';

// Must start with a lowercase letter, followed by zero or more alphanumeric characters.
// Safe for PostgreSQL columns, GraphQL field names, and JavaScript properties.
export const METADATA_NAME_REGEX = /^[a-z][a-zA-Z0-9]*$/;

export const IDENTIFIER_MIN_CHAR_LENGTH = 1;

export enum MetadataNameValidationFailureReason {
  INVALID_FORMAT = 'INVALID_FORMAT',
  TOO_LONG = 'TOO_LONG',
  TOO_SHORT = 'TOO_SHORT',
  RESERVED_KEYWORD = 'RESERVED_KEYWORD',
}

export type MetadataNameValidationError = {
  reason: MetadataNameValidationFailureReason;
  value: string;
  message: string;
};

export const validateMetadataName = ({
  name,
  checkReservedKeywords = false,
}: {
  name: string;
  checkReservedKeywords?: boolean;
}): MetadataNameValidationError | null => {
  if (name.length < IDENTIFIER_MIN_CHAR_LENGTH) {
    return {
      reason: MetadataNameValidationFailureReason.TOO_SHORT,
      value: name,
      message: `Name must be at least ${IDENTIFIER_MIN_CHAR_LENGTH} character(s) long`,
    };
  }

  if (name.length > IDENTIFIER_MAX_CHAR_LENGTH) {
    return {
      reason: MetadataNameValidationFailureReason.TOO_LONG,
      value: name,
      message: `Name must be at most ${IDENTIFIER_MAX_CHAR_LENGTH} characters long`,
    };
  }

  if (!METADATA_NAME_REGEX.test(name)) {
    return {
      reason: MetadataNameValidationFailureReason.INVALID_FORMAT,
      value: name,
      message:
        'Name must start with a lowercase letter and contain only alphanumeric characters',
    };
  }

  if (
    checkReservedKeywords &&
    RESERVED_METADATA_NAME_KEYWORDS.includes(name)
  ) {
    return {
      reason: MetadataNameValidationFailureReason.RESERVED_KEYWORD,
      value: name,
      message:
        'This name is reserved. Use a different name or the system will add "Custom" suffix',
    };
  }

  return null;
};
