import {
  validateMetadataName,
  isValidMetadataName,
} from '@/metadata/utils/validate-metadata-name.util';

describe('validateMetadataName', () => {
  it('should return null for valid camelCase names', () => {
    expect(validateMetadataName('myField')).toBeNull();
    expect(validateMetadataName('camelCaseString')).toBeNull();
    expect(validateMetadataName('a')).toBeNull();
    expect(validateMetadataName('fieldName123')).toBeNull();
  });

  it('should return EMPTY for empty string', () => {
    expect(validateMetadataName('')).toBe('EMPTY');
  });

  it('should return TOO_LONG for names exceeding 63 characters', () => {
    const longName = 'a' + 'b'.repeat(63);
    expect(validateMetadataName(longName)).toBe('TOO_LONG');
  });

  it('should return null for names exactly 63 characters', () => {
    const exactName = 'a' + 'b'.repeat(62);
    expect(validateMetadataName(exactName)).toBeNull();
  });

  it('should return INVALID_FORMAT for names starting with uppercase', () => {
    expect(validateMetadataName('NotCamelCase')).toBe('INVALID_FORMAT');
  });

  it('should return INVALID_FORMAT for names starting with a number', () => {
    expect(validateMetadataName('123field')).toBe('INVALID_FORMAT');
  });

  it('should return INVALID_FORMAT for names containing spaces', () => {
    expect(validateMetadataName('hello world')).toBe('INVALID_FORMAT');
  });

  it('should return INVALID_FORMAT for names containing special characters', () => {
    expect(validateMetadataName('my-field')).toBe('INVALID_FORMAT');
    expect(validateMetadataName('my_field')).toBe('INVALID_FORMAT');
    expect(validateMetadataName('my.field')).toBe('INVALID_FORMAT');
  });

  it('should return RESERVED for reserved keywords', () => {
    expect(validateMetadataName('user')).toBe('RESERVED');
    expect(validateMetadataName('users')).toBe('RESERVED');
    expect(validateMetadataName('workspace')).toBe('RESERVED');
    expect(validateMetadataName('event')).toBe('RESERVED');
    expect(validateMetadataName('type')).toBe('RESERVED');
  });

  it('should allow reserved keywords when allowReserved is true', () => {
    expect(
      validateMetadataName('user', { allowReserved: true }),
    ).toBeNull();
    expect(
      validateMetadataName('event', { allowReserved: true }),
    ).toBeNull();
  });
});

describe('isValidMetadataName', () => {
  it('should return true for valid names', () => {
    expect(isValidMetadataName('myField')).toBe(true);
  });

  it('should return false for invalid names', () => {
    expect(isValidMetadataName('')).toBe(false);
    expect(isValidMetadataName('NotValid')).toBe(false);
    expect(isValidMetadataName('user')).toBe(false);
  });

  it('should return true for reserved names when allowReserved is true', () => {
    expect(isValidMetadataName('user', { allowReserved: true })).toBe(true);
  });
});
