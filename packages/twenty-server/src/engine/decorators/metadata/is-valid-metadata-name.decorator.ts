import {
  registerDecorator,
  type ValidationOptions,
  type ValidationArguments,
} from 'class-validator';
import { isValidMetadataName } from 'twenty-shared/metadata';

export function IsValidMetadataName(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'IsValidName',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        // oxlint-disable-next-line typescript/no-explicit-any
        validate(value: any) {
          if (typeof value !== 'string') return false;

          return isValidMetadataName(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} is not a valid metadata name: must start with a lowercase letter, contain only alphanumeric characters, not exceed 63 characters, and not be a reserved keyword`;
        },
      },
    });
  };
}
