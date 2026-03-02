export interface AppError {
  code: string;
  message: string;
  httpStatus: number;
}

function err(code: string, message: string, httpStatus: number): AppError {
  return { code, message, httpStatus };
}

export const Errors = {
  // Auth
  AUTH_MISSING_FIELDS:       err('AUTH_MISSING_FIELDS', 'Email and password are required', 400),
  AUTH_INVALID_CREDENTIALS:  err('AUTH_INVALID_CREDENTIALS', 'Invalid credentials', 401),
  AUTH_UNAUTHORIZED:         err('AUTH_UNAUTHORIZED', 'Unauthorized', 401),
  AUTH_FORBIDDEN:            err('AUTH_FORBIDDEN', 'Access denied', 403),

  // Organization
  ORG_NAME_REQUIRED:         err('ORG_NAME_REQUIRED', 'Name is required', 400),
  ORG_ALREADY_EXISTS:        err('ORG_ALREADY_EXISTS', 'Organization already exists', 409),
  ORG_NOT_FOUND:             err('ORG_NOT_FOUND', 'Organization not found', 404),

  // User
  USER_MISSING_FIELDS:       err('USER_MISSING_FIELDS', 'Email, password, and role are required', 400),
  USER_NEEDS_ORG:            err('USER_NEEDS_ORG', 'Users must belong to an organization', 400),
  USER_ALREADY_EXISTS:       err('USER_ALREADY_EXISTS', 'User with this email already exists', 409),
  USER_NOT_FOUND:            err('USER_NOT_FOUND', 'User not found', 404),

  // Meter
  METER_MISSING_FIELDS:      err('METER_MISSING_FIELDS', 'Name and organizationId are required', 400),
  METER_NOT_FOUND:           err('METER_NOT_FOUND', 'Meter not found', 404),

  // Meter Reading
  READING_MISSING_FIELDS:    err('READING_MISSING_FIELDS', 'meterId, timestamp, and index_kwh are required', 400),
  READING_INVALID_INDEX:     err('READING_INVALID_INDEX', 'index_kwh must be a non-negative number', 400),
  READING_INVALID_TIMESTAMP: err('READING_INVALID_TIMESTAMP', 'Invalid timestamp format', 400),
  READING_INDEX_TOO_LOW:     err('READING_INDEX_TOO_LOW', 'New reading cannot be lower than the previous reading', 400),
  READING_METER_FORBIDDEN:   err('READING_METER_FORBIDDEN', 'Access denied: meter does not belong to your organization', 403),
  READING_METER_UNASSIGNED:  err('READING_METER_UNASSIGNED', 'Access denied: you are not assigned to this meter', 403),

  // Report
  REPORT_NO_ORG:             err('REPORT_NO_ORG', 'User does not belong to an organization', 403),

  // Meter Assignment
  ASSIGN_MISSING_FIELDS:     err('ASSIGN_MISSING_FIELDS', 'meterId and userId are required', 400),
  ASSIGN_ORG_MISMATCH:       err('ASSIGN_ORG_MISMATCH', 'User and meter must belong to the same organization', 400),
  ASSIGN_ALREADY_EXISTS:     err('ASSIGN_ALREADY_EXISTS', 'Assignment already exists', 409),
  ASSIGN_NOT_FOUND:          err('ASSIGN_NOT_FOUND', 'Assignment not found', 404),

  // Validation
  VALIDATION_ERROR:          err('VALIDATION_ERROR', 'Validation error', 400),

  // Rate limit
  RATE_LIMIT:                err('RATE_LIMIT', 'Too many requests, please try again later', 429),
} as const;

/** Throw a structured app error that the global handler can pick up */
export class AppException extends Error {
  httpCode: number;
  code: string;

  constructor(appError: AppError, detail?: string) {
    super(detail || appError.message);
    this.code = appError.code;
    this.httpCode = appError.httpStatus;
  }
}
