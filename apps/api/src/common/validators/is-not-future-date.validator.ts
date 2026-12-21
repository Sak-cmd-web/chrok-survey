import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function IsValidPastOrPresentDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValidPastOrPresentDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
          }
          const parsed = new Date(`${value}T00:00:00.000Z`);
          if (Number.isNaN(parsed.getTime())) {
            return false;
          }
          const [year, month, day] = value.split('-').map(Number);
          if (
            parsed.getUTCFullYear() !== year ||
            parsed.getUTCMonth() + 1 !== month ||
            parsed.getUTCDate() !== day
          ) {
            return false;
          }
          const endOfToday = new Date();
          endOfToday.setUTCHours(23, 59, 59, 999);
          return parsed <= endOfToday;
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid YYYY-MM-DD date not in the future`;
        },
      },
    });
  };
}
