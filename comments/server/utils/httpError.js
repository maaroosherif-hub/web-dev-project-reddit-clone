// An Error that also carries an HTTP status code.
// Controllers write:  throw new HttpError(404, 'Comment not found')
// and the error handler turns it into  res.status(404).json({ message })
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
