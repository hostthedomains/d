export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (what) => new AppError(404, 'NOT_FOUND', `${what} not found`);
export const conflict = (message) => new AppError(409, 'CONFLICT', message);
export const badRequest = (message) => new AppError(400, 'BAD_REQUEST', message);
export const forbidden = (message = 'Forbidden') => new AppError(403, 'FORBIDDEN', message);

export const ok = (res, data = null, { status = 200, meta = null } = {}) =>
  res.status(status).json({ success: true, data, error: null, meta });

export const fail = (res, status, code, message, details) =>
  res.status(status).json({ success: false, data: null, error: { code, message, details }, meta: null });
