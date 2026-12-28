/**
 * A Vercel AI SDK tool that validates email addresses with the email-validation.org API.
 *
 *   import { generateText } from 'ai';
 *   import { emailValidationTools } from '@email-validation/ai-sdk';
 *
 *   const { text } = await generateText({ model, tools: emailValidationTools(), prompt }); // EV_API_KEY
 *
 * The tool is a plain AI SDK tool (`tool()` from `ai`, a peer dependency, 6.x or 7.x), so it works wherever AI SDK
 * tools do: `generateText`, `streamText`, an agent, or your own loop.
 */
import type { ValidationResult } from '@email-validation/sdk';
import { type Tool } from 'ai';
import { type CheckerOptions } from './checker.ts';
import { TOOL_NAME, type ToolErrorResult } from './messages.ts';
export { DEFAULT_BASE_URL, EU_BASE_URL, STATUSES, type ValidationResult } from '@email-validation/sdk';
export { DEFAULT_CHECK_TIMEOUT, DEFAULT_TIMEOUT, USER_AGENT } from './checker.ts';
export { ARGS_SCHEMA, DESCRIPTION, TOOL_NAME, type ToolErrorDetail, type ToolErrorResult } from './messages.ts';
export { VERSION } from './version.ts';
export interface EmailValidationToolOptions extends CheckerOptions {
    /** The tool's description for the model (default: when to call it and what each status means). */
    description?: string | undefined;
}
/** The tool's argument: the one address to check. */
export interface ValidateEmailInput {
    email: string;
}
/** What `execute` returns: the API's result, or an error result (an `error` object and no status). */
export type EmailValidationOutput = ValidationResult | ToolErrorResult;
/** What `execute` needs besides the input (the AI SDK passes more; `context` is not used). */
export interface EmailValidationExecuteOptions {
    toolCallId: string;
    messages: unknown[];
    abortSignal?: AbortSignal | undefined;
}
/**
 * The tool's type: an AI SDK `Tool` whose `execute` is always there and returns one output (so TypeScript code can
 * call it without `!`, and without the `context` that `ai` 7's own options type asks for).
 */
export type EmailValidationTool = {
    execute(input: ValidateEmailInput, options: EmailValidationExecuteOptions): Promise<EmailValidationOutput>;
} & Tool<ValidateEmailInput, EmailValidationOutput>;
/** Whether an output is an error result (the check did not finish) rather than the API's result. */
export declare function isErrorResult(output: unknown): output is ToolErrorResult;
/**
 * Validates one email address with the email-validation.org API: an AI SDK tool for the `tools` of `generateText`,
 * `streamText` or an agent. Put it under the name `validate_email` ({@link TOOL_NAME}), or use
 * {@link emailValidationTools}, which does.
 *
 * The API key comes from `apiKey` or the `EV_API_KEY` environment variable, the endpoint from `baseUrl` or
 * `EV_BASE_URL` (default the US endpoint; `EU_BASE_URL` for EU data residency, the same key works). `checkTimeout`
 * (5 to 15 seconds, default 10) is the time the service may spend on a check; `timeout` (default 15) is how long the
 * tool waits for the answer. Each call is one attempt: nothing is retried.
 *
 * `execute` returns the API's result (the model gets it as JSON), or, when the check does not finish, an error result
 * `{ error: { code, message, … } }` with no status, which the model gets as an error (`error-json`). It is returned,
 * not thrown, so the generation goes on and the model can tell the user. An abort through the AI SDK's `abortSignal`
 * is not a result: `execute` rejects with the signal's reason.
 */
export declare function emailValidationTool(options?: EmailValidationToolOptions): EmailValidationTool;
/**
 * The tool under its name, ready for `tools`: `{ validate_email: emailValidationTool(options) }`. Spread it to add
 * your own tools: `tools: { ...emailValidationTools(), ...myTools }`.
 */
export declare function emailValidationTools(options?: EmailValidationToolOptions): Record<typeof TOOL_NAME, EmailValidationTool>;
