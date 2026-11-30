/**
 * A rule of the data layer that a person can break by what they typed: approving with no way it
 * was verified, a position with no source, a status the item cannot have. The `code` is stable
 * (snake_case) and is all the review API sends back; the review page translates it
 * (`review.errors.<code>`). The message is for logs and tests and, like every error thrown by a
 * repository, holds nothing a person wrote.
 *
 * A bug of the caller (an empty reviewer name, a column that does not exist) is a plain `Error`,
 * not a `RuleError`: it is the server's failure, never the reviewer's.
 */
export class RuleError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "RuleError";
    this.code = code;
  }
}
