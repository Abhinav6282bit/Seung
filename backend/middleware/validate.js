import { AppError } from '../utils/apiHelpers.js';
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new AppError('Please check your input fields.', 400, 'VALIDATION_ERROR', result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))));
    }
    req[source] = result.data;
    return next();
  };
}
