/**
 * @file request.utils.ts
 * @description Safe helper utilities for extracting values from Express request objects.
 * Always prefer reading from `req.validated` after Zod validation middleware runs.
 * Use these helpers only when direct access is needed before or outside validated middleware.
 *
 * - `req.params` — always string (Express routing guarantees this)
 * - `req.query`  — can be `string | string[] | ParsedQs | ParsedQs[]` (multi-value)
 */

import { Request } from 'express';
import { ParsedQs } from 'qs';

/**
 * Safely extracts a single string value from a query parameter.
 * Returns null if the value is missing, an array, or a nested object.
 *
 * @param {string | string[] | ParsedQs | ParsedQs[] | undefined} value - The raw query value.
 * @returns {string | null} The string value, or null if not a plain string.
 *
 * @example
 * const code = queryString(req.query.code);
 * if (!code) { failure(...); return; }
 */
export const queryString = (
  value: string | string[] | ParsedQs | ParsedQs[] | undefined,
): string | null => {
  if (typeof value === 'string') return value;

  return null;
};

/**
 * Extracts a route parameter as a string.
 * Express route params are always strings — this avoids scattered `as string` casts.
 *
 * @param {Request} req - The Express request object.
 * @param {string}  key - The parameter name to extract.
 * @returns {string} The parameter value.
 *
 * @example
 * const id = param(req, "id");
 */
export const param = (req: Request, key: string): string => {
  return req.params[key] as string;
};
