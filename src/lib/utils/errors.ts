/**
 * Custom error classes for Pocket Quant.
 * All API routes return consistent JSON:
 * { success: boolean, data?: T, error?: { code: string, message: string } }
 */

export class PocketQuantError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'PocketQuantError';
  }
}

export class ExchangeAPIError extends PocketQuantError {
  constructor(exchange: string, message: string) {
    super(`${exchange}: ${message}`, 'EXCHANGE_ERROR', 502);
    this.name = 'ExchangeAPIError';
  }
}

export class InsufficientDataError extends PocketQuantError {
  constructor(metric: string, required: number, available: number) {
    super(
      `${metric} requires ${required} data points, only ${available} available`,
      'INSUFFICIENT_DATA',
      422
    );
    this.name = 'InsufficientDataError';
  }
}

export class TierRestrictionError extends PocketQuantError {
  constructor(feature: string, requiredTier: string) {
    super(
      `${feature} requires ${requiredTier} tier`,
      'TIER_RESTRICTED',
      403
    );
    this.name = 'TierRestrictionError';
  }
}

/**
 * Standard API response helper
 */
export function apiSuccess<T>(data: T) {
  return Response.json({ success: true, data });
}

export function apiError<T>(error: PocketQuantError, data?: T) {
  return Response.json(
    {
      success: false,
      ...(data !== undefined ? { data } : {}),
      error: { code: error.code, message: error.message },
    },
    { status: error.statusCode }
  );
}

export function apiValidationError(message: string) {
  return Response.json(
    {
      success: false,
      error: { code: 'VALIDATION_ERROR', message },
    },
    { status: 400 }
  );
}
