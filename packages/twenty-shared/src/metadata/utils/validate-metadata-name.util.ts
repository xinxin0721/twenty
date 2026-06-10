import { IDENTIFIER_MAX_CHAR_LENGTH } from '../constants/identifier-max-char-length.constant';
import { METADATA_NAME_REGEX } from '../constants/metadata-name-regex.constant';
import { RESERVED_METADATA_NAME_KEYWORDS } from '../constants/reserved-metadata-name-keywords.constant';

export type MetadataNameValidationError =
  | 'EMPTY'
  | 'TOO_LONG'
  | 'INVALID_FORMAT'
  | 'RESERVED';

export const validateMetadataName = (
  name: string,
  { allowReserved = false }: { allowReserved?: boolean } = {},
): MetadataNameValidationError | null => {
  if (!name || name.length === 0) return 'EMPTY';
  if (name.length > IDENTIFIER_MAX_CHAR_LENGTH) return 'TOO_LONG';
  if (!METADATA_NAME_REGEX.test(name)) return 'INVALID_FORMAT';
  if (!allowReserved && RESERVED_METADATA_NAME_KEYWORDS.includes(name))
    return 'RESERVED';

  return null;
};

export const isValidMetadataName = (
  name: string,
  options?: { allowReserved?: boolean },
): boolean => validateMetadataName(name, options) === null;
