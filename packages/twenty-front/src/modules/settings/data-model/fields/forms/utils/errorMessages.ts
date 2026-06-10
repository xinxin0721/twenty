export enum errors {
  LabelNotUnique = 'LABEL_NOT_UNIQUE',
  LabelNotFormattable = 'LABEL_NOT_FORMATTABLE',
  LabelEmpty = 'LABEL_EMPTY',
  LabelTooLong = 'LABEL_TOO_LONG',
}

export const getErrorMessageFromError = (error?: string) => {
  switch (error) {
    case errors.LabelEmpty:
      return 'Name cannot be empty.';
    case errors.LabelNotFormattable:
      return 'Name should start with a letter.';
    case errors.LabelNotUnique:
      return 'This name is already used.';
    case errors.LabelTooLong:
      return 'Name is too long (maximum 63 characters).';
    default:
      return '';
  }
};
