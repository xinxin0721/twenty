import camelCase from 'lodash.camelcase';
import { z } from 'zod';
import {
  IDENTIFIER_MAX_CHAR_LENGTH,
  RESERVED_METADATA_NAME_KEYWORDS,
} from 'twenty-shared/metadata';

export const camelCaseStringSchema = z
  .string()
  .max(IDENTIFIER_MAX_CHAR_LENGTH, 'Name is too long')
  .refine((value) => camelCase(value) === value, {
    message: 'String should be camel case',
  })
  .refine((name) => !RESERVED_METADATA_NAME_KEYWORDS.includes(name), {
    message: 'This name is reserved',
  });
