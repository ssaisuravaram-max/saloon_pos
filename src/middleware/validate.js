const AppError = require('../utils/AppError');

// Express 5 makes req.query read-only, so parsed values go on req.valid.
const validate = (schemas) => (req, _res, next) => {
  req.valid = req.valid || {};
  for (const source of ['body', 'params', 'query']) {
    if (!schemas[source]) continue;
    const result = schemas[source].safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return next(new AppError('Validation failed', 400, details));
    }
    req.valid[source] = result.data;
  }
  next();
};

module.exports = validate;
