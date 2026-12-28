/**
 * What the model reads: the tool's name, description and argument, and the error results: the same words as our
 * OpenAI Agents SDK and Mastra tools, so our agent tools behave alike. The status meanings follow the site's
 * status catalogue; nothing here promises an accuracy or a speed.
 */
import type { EmailValidationError } from '@email-validation/sdk';
export declare const TOOL_NAME = "validate_email";
export declare const DESCRIPTION: string;
export declare const EMAIL_DESCRIPTION: string;
/**
 * The tool's argument as the JSON Schema a chat model receives: one required string, `email`. The AI SDK sends it to
 * the model as is (`jsonSchema()`, no validator of its own), so the tool checks the argument itself before it sends
 * anything: a model's call without one string `email` gets {@link INVALID_ARGUMENTS}.
 */
export declare const ARGS_SCHEMA: {
    type: string;
    properties: {
        email: {
            type: string;
            description: string;
        };
    };
    required: string[];
};
/** The `error` object of an error result. It has no `status`, so a failed check is never read as a verdict. */
export interface ToolErrorDetail {
    code: string;
    message: string;
    address_checked: false;
    can_retry: boolean;
    retry_after_seconds: number | null;
    http_status: number | null;
    request_id: string | null;
}
export interface ToolErrorResult {
    error: ToolErrorDetail;
}
export declare function payload(code: string, message: string, extra: {
    canRetry: boolean;
    httpStatus?: number | null;
    requestId?: string | null;
    retryAfterSeconds?: number | null;
}): ToolErrorResult;
/** True when `text` holds 12 or more characters of the key in a row: such a value is never kept. */
export declare function sharesKey(text: string, key: string): boolean;
/** A request id of our shape (`req_` and 22 letters or digits), else null. */
export declare function requestIdOf(value: unknown, key: string): string | null;
/** Our own fixed text per error code (never the API's message, never the key or the address). */
export declare function fromError(error: EmailValidationError, timeoutSeconds: number, key?: string): ToolErrorResult;
/**
 * A 200 answer that is not a validation result (status 200, code unexpected_response). A shared constant: hand out
 * `structuredClone(NOT_A_RESULT)`, never the object itself.
 */
export declare const NOT_A_RESULT: ToolErrorResult;
/** The model's call had no one string `email`. A shared constant: hand out `structuredClone(INVALID_ARGUMENTS)`. */
export declare const INVALID_ARGUMENTS: ToolErrorResult;
/** The one address in `value`, without spaces around it; null for any other text, which is never sent. */
export declare function oneAddress(value: string): string | null;
/**
 * The `email` string is not one address ({@link oneAddress}): nothing was sent. The text never repeats it. A shared
 * constant: hand out `structuredClone(NOT_AN_ADDRESS)`.
 */
export declare const NOT_AN_ADDRESS: ToolErrorResult;
