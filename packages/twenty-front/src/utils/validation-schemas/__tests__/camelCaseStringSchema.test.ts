import { type ZodSafeParseError } from 'zod';

import { camelCaseStringSchema } from '~/utils/validation-schemas/camelCaseStringSchema';

describe('camelCaseStringSchema', () => {
  it('validates a camel case string', () => {
    const result = camelCaseStringSchema.safeParse('camelCaseString');
    expect(result.success).toBe(true);
  });

  it('fails for non-camel case strings', () => {
    const result = camelCaseStringSchema.safeParse('NotCamelCase');
    expect(result.success).toBe(false);
    const issues = (result as ZodSafeParseError<string>).error.issues;
    expect(issues.some((i) => i.message === 'String should be camel case')).toBe(
      true,
    );
  });

  it('fails for names exceeding 63 characters', () => {
    const longName = 'a' + 'b'.repeat(63);
    const result = camelCaseStringSchema.safeParse(longName);
    expect(result.success).toBe(false);
    const issues = (result as ZodSafeParseError<string>).error.issues;
    expect(issues.some((i) => i.message === 'Name is too long')).toBe(true);
  });

  it('passes for names exactly 63 characters', () => {
    const exactName = 'a' + 'b'.repeat(62);
    const result = camelCaseStringSchema.safeParse(exactName);
    expect(result.success).toBe(true);
  });

  it('fails for reserved keywords', () => {
    const result = camelCaseStringSchema.safeParse('user');
    expect(result.success).toBe(false);
    const issues = (result as ZodSafeParseError<string>).error.issues;
    expect(issues.some((i) => i.message === 'This name is reserved')).toBe(
      true,
    );
  });

  it('passes for non-reserved camelCase names', () => {
    const result = camelCaseStringSchema.safeParse('myCustomField');
    expect(result.success).toBe(true);
  });
});
