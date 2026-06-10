import {
  IDENTIFIER_MIN_CHAR_LENGTH,
  MetadataNameValidationFailureReason,
  METADATA_NAME_REGEX,
  validateMetadataName,
} from '@/metadata/utils/is-valid-metadata-name.util';

describe('METADATA_NAME_REGEX', () => {
  it.each([
    ['myField', true],
    ['a', true],
    ['fieldName123', true],
    ['myFieldName', true],
    ['z', true],
    ['abc', true],
  ])('should accept valid name "%s"', (input, expected) => {
    expect(METADATA_NAME_REGEX.test(input)).toBe(expected);
  });

  it.each([
    ['MyField', false],
    ['my-field', false],
    ['my_field', false],
    ['123field', false],
    ['my field', false],
    ['', false],
    ['field.name', false],
    ['field/name', false],
    ['UPPER', false],
  ])('should reject invalid name "%s"', (input, expected) => {
    expect(METADATA_NAME_REGEX.test(input)).toBe(expected);
  });
});

describe('IDENTIFIER_MIN_CHAR_LENGTH', () => {
  it('should be 1', () => {
    expect(IDENTIFIER_MIN_CHAR_LENGTH).toBe(1);
  });
});

describe('validateMetadataName', () => {
  it('should return null for valid names', () => {
    expect(validateMetadataName({ name: 'myField' })).toBeNull();
    expect(validateMetadataName({ name: 'a' })).toBeNull();
    expect(validateMetadataName({ name: 'fieldName123' })).toBeNull();
  });

  it('should return TOO_LONG for names exceeding 63 characters', () => {
    const longName = 'a' + 'b'.repeat(63);
    const result = validateMetadataName({ name: longName });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(MetadataNameValidationFailureReason.TOO_LONG);
    expect(result?.value).toBe(longName);
  });

  it('should return TOO_SHORT for empty names', () => {
    const result = validateMetadataName({ name: '' });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(MetadataNameValidationFailureReason.TOO_SHORT);
  });

  it('should return INVALID_FORMAT for names with dashes', () => {
    const result = validateMetadataName({ name: 'my-field' });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(
      MetadataNameValidationFailureReason.INVALID_FORMAT,
    );
    expect(result?.value).toBe('my-field');
  });

  it('should return INVALID_FORMAT for names starting with uppercase', () => {
    const result = validateMetadataName({ name: 'MyField' });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(
      MetadataNameValidationFailureReason.INVALID_FORMAT,
    );
  });

  it('should return INVALID_FORMAT for names with underscores', () => {
    const result = validateMetadataName({ name: 'my_field' });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(
      MetadataNameValidationFailureReason.INVALID_FORMAT,
    );
  });

  it('should return INVALID_FORMAT for names starting with a digit', () => {
    const result = validateMetadataName({ name: '123field' });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(
      MetadataNameValidationFailureReason.INVALID_FORMAT,
    );
  });

  it('should return RESERVED_KEYWORD when checkReservedKeywords is true', () => {
    const result = validateMetadataName({
      name: 'user',
      checkReservedKeywords: true,
    });
    expect(result).not.toBeNull();
    expect(result?.reason).toBe(
      MetadataNameValidationFailureReason.RESERVED_KEYWORD,
    );
    expect(result?.value).toBe('user');
  });

  it('should NOT check reserved keywords by default', () => {
    const result = validateMetadataName({ name: 'user' });
    expect(result).toBeNull();
  });

  it('should accept a reserved name when checkReservedKeywords is false', () => {
    const result = validateMetadataName({
      name: 'event',
      checkReservedKeywords: false,
    });
    expect(result).toBeNull();
  });

  it.each(['not', 'or', 'and'])(
    'should reject GraphQL reserved word "%s" when checkReservedKeywords is true',
    (name) => {
      const result = validateMetadataName({
        name,
        checkReservedKeywords: true,
      });
      expect(result).not.toBeNull();
      expect(result?.reason).toBe(
        MetadataNameValidationFailureReason.RESERVED_KEYWORD,
      );
    },
  );
});
