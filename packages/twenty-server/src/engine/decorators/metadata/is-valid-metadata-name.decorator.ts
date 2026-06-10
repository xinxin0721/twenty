import {
  registerDecorator,
  type ValidationOptions,
  type ValidationArguments,
} from 'class-validator';
import {
  MetadataNameValidationFailureReason,
  validateMetadataName,
} from 'twenty-shared/metadata';

export function IsValidMetadataName(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'IsValidMetadataName',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        // oxlint-disable-next-line typescript/no-explicit-any
        validate(value: any) {
          if (typeof value !== 'string') return false;

          return (
            validateMetadataName({
              name: value,
              checkReservedKeywords: true,
            }) === null
          );
        },
        defaultMessage(args: ValidationArguments) {
          const value = args.value as string;
          const error = validateMetadataName({
            name: value,
            checkReservedKeywords: true,
          });

          if (!error) {
            return `${args.property} has failed the name validation check`;
          }

          const reasonLabel = (() => {
            switch (error.reason) {
              case MetadataNameValidationFailureReason.INVALID_FORMAT:
                return 'invalid format';
              case MetadataNameValidationFailureReason.TOO_LONG:
                return 'too long';
              case MetadataNameValidationFailureReason.TOO_SHORT:
                return 'too short';
              case MetadataNameValidationFailureReason.RESERVED_KEYWORD:
                return 'reserved keyword';
            }
          })();

          return `${args.property} "${value}" is invalid (${reasonLabel}): ${error.message}`;
        },
      },
    });
  };
}
