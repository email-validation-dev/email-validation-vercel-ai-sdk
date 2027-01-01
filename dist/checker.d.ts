/**
 * One check through `POST /v1/validate`, with no AI SDK in it: the tool (index.ts) adds the model-facing layer.
 *
 * It calls the API through the official JavaScript SDK (`@email-validation/sdk`), which builds the request, keeps the
 * key out of every error, never follows a redirect and bounds each attempt as a whole. This module adds one attempt
 * per call (no retries), an origin allowlist (our US and EU hosts over https, or plain http only to this machine for
 * local testing: it refuses every other host and plain http elsewhere), the package's User-Agent, and an error result
 * the model can read instead of a status.
 */
import { type ValidationResult } from '@email-validation/sdk';
import { type ToolErrorResult } from './messages.ts';
/** Seconds the service may spend on a check by default (the API takes 5 to 15). */
export declare const DEFAULT_CHECK_TIMEOUT = 10;
/** Seconds the tool waits for the answer by default: a few above the check's own limit. */
export declare const DEFAULT_TIMEOUT = 15;
export declare const USER_AGENT = "email-validation-ai-sdk/1.1.7 (email-validation-js/1.3.1)";
export interface CheckerOptions {
    /** Your API key (`ev_live_…`). Default: the `EV_API_KEY` environment variable. */
    apiKey?: string | undefined;
    /**
     * `https://api.email-validation.org` (default, or the `EV_BASE_URL` environment variable) or `EU_BASE_URL`
     * (`https://api-eu.email-validation.org`, EU data residency; the same key works). Plain `http://` only to
     * `localhost`, `127.0.0.1` or `[::1]`, for local testing.
     */
    baseUrl?: string | undefined;
    /** Seconds the service may spend on a check: a whole number from 5 to 15 (default 10). */
    checkTimeout?: number | undefined;
    /** Seconds the tool waits for the whole answer; above `checkTimeout` (default 15). */
    timeout?: number | undefined;
    /** Replaces the global `fetch` under the tool's own checks (a proxy, or a test's stub). */
    fetch?: typeof globalThis.fetch | undefined;
}
export type Outcome = {
    ok: true;
    result: ValidationResult;
} | {
    ok: false;
    error: ToolErrorResult;
};
export declare function checkedOrigin(baseUrl: string): string;
/** The transport the SDK gets: the configured origin only, the package's User-Agent, redirects never followed. */
export declare function taggedFetch(origin: string, base: typeof globalThis.fetch | undefined): typeof globalThis.fetch;
export declare class Checker {
    #private;
    readonly baseUrl: string;
    constructor(options?: CheckerOptions);
    /**
     * Checks one address. A check that does not finish is an error result, never a status. An abort through `signal`
     * is not a result: it rejects with the signal's reason.
     */
    check(email: string, signal?: AbortSignal): Promise<Outcome>;
}
