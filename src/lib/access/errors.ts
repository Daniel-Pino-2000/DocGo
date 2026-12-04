/** No valid session: 401 (#9). */
export class UnauthenticatedError extends Error {
  constructor(message = "Sign in first.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/** The document doesn't exist, or the user has no access to it: the API answers 404 either way (#8). */
export class NotFoundError extends Error {
  constructor(message = "Document not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

/** The user can see the document but not do this to it (a shared user deleting or sharing): 403. */
export class ForbiddenError extends Error {
  constructor(message = "Only the owner can do that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** A save named an older version than the stored one: 409, with the current version (#9, #12). */
export class ConflictError extends Error {
  constructor(
    message: string,
    readonly currentVersion: number,
  ) {
    super(message);
    this.name = "ConflictError";
  }
}
