// An error that carries an HTTP status, e.g. throw httpError(404, 'Community not found')
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
