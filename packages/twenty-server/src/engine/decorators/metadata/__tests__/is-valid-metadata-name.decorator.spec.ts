import { validate } from 'class-validator';

import { IsValidMetadataName } from 'src/engine/decorators/metadata/is-valid-metadata-name.decorator';

class TestDto {
  @IsValidMetadataName()
  name: string;
}

const buildDto = (name: string): TestDto => {
  const dto = new TestDto();
  dto.name = name;

  return dto;
};

describe('IsValidMetadataName', () => {
  it.each([
    ['myField'],
    ['a'],
    ['fieldName123'],
    ['myFieldName'],
    ['abcDef'],
  ])('should accept valid name "%s"', async (name) => {
    const errors = await validate(buildDto(name));
    expect(errors).toHaveLength(0);
  });

  it.each([
    ['MyField'],
    ['my-field'],
    ['my_field'],
    ['123field'],
    ['my field'],
    ['field.name'],
    ['UPPER'],
  ])('should reject invalid name "%s"', async (name) => {
    const errors = await validate(buildDto(name));
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('name');
  });

  it('should reject reserved keywords', async () => {
    const errors = await validate(buildDto('user'));
    expect(errors).toHaveLength(1);
  });

  it('should reject names longer than 63 characters', async () => {
    const longName = 'a' + 'b'.repeat(63);
    const errors = await validate(buildDto(longName));
    expect(errors).toHaveLength(1);
  });

  it('should include the property name and value in the error message', async () => {
    const errors = await validate(buildDto('my-field'));
    expect(errors).toHaveLength(1);
    const constraints = errors[0].constraints;
    expect(constraints).toBeDefined();
    const message = Object.values(constraints!)[0];
    expect(message).toContain('name');
    expect(message).toContain('my-field');
    expect(message).toContain('invalid format');
  });

  it('should include reserved keyword reason in the error message', async () => {
    const errors = await validate(buildDto('user'));
    expect(errors).toHaveLength(1);
    const constraints = errors[0].constraints;
    expect(constraints).toBeDefined();
    const message = Object.values(constraints!)[0];
    expect(message).toContain('reserved keyword');
  });

  it('should return false for non-string values', async () => {
    const dto = new TestDto();
    // oxlint-disable-next-line typescript/no-explicit-any
    (dto as any).name = 123;
    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
  });
});
