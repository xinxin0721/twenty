import { type ZodSafeParseError } from 'zod';

import { camelCaseStringSchema } from '~/utils/validation-schemas/camelCaseStringSchema';

describe('camelCaseStringSchema', () => {
  it('validates a camel case string', () => {
    const result = camelCaseStringSchema.safeParse('camelCaseString');
    expect(result.success).toBe(true);
  });

  it('validates a single lowercase letter', () => {
    const result = camelCaseStringSchema.safeParse('a');
    expect(result.success).toBe(true);
  });

  it('validates a name with numbers', () => {
    const result = camelCaseStringSchema.safeParse('fieldName123');
    expect(result.success).toBe(true);
  });

  it('fails for non-camel case strings', () => {
    const result = camelCaseStringSchema.safeParse('NotCamelCase');
    expect(result.success).toBe(false);
    expect((result as ZodSafeParseError<string>).error.issues).toEqual([
      {
        code: 'custom',
        message:
          'Name must start with a lowercase letter and contain only alphanumeric characters (e.g. "myFieldName")',
        path: [],
      },
    ]);
  });

  it('fails for names with dashes', () => {
    const result = camelCaseStringSchema.safeParse('my-field');
    expect(result.success).toBe(false);
  });

  it('fails for names with underscores', () => {
    const result = camelCaseStringSchema.safeParse('my_field');
    expect(result.success).toBe(false);
  });

  it('fails for names starting with a digit', () => {
    const result = camelCaseStringSchema.safeParse('123field');
    expect(result.success).toBe(false);
  });

  it('fails for names with spaces', () => {
    const result = camelCaseStringSchema.safeParse('my field');
    expect(result.success).toBe(false);
  });
});
