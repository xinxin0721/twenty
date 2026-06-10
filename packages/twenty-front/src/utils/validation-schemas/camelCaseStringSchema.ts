import { z } from 'zod';
import { METADATA_NAME_REGEX } from 'twenty-shared/metadata';

export const camelCaseStringSchema = z
  .string()
  .refine((value) => METADATA_NAME_REGEX.test(value), {
    error:
      'Name must start with a lowercase letter and contain only alphanumeric characters (e.g. "myFieldName")',
  });
