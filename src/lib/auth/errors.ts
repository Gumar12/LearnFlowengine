export class AuthError extends Error {
  readonly code = "UNAUTHORIZED";
  readonly status = 401;

  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthError";
  }
}

export const genericAuthFailureMessage = "Invalid email or password.";
