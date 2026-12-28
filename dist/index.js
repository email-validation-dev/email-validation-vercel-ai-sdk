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
import { jsonSchema, tool } from 'ai';
import { Checker } from './checker.js';
import { ARGS_SCHEMA, DESCRIPTION, INVALID_ARGUMENTS, TOOL_NAME } from './messages.js';
export { DEFAULT_BASE_URL, EU_BASE_URL, STATUSES } from '@email-validation/sdk';
export { DEFAULT_CHECK_TIMEOUT, DEFAULT_TIMEOUT, USER_AGENT } from './checker.js';
export { ARGS_SCHEMA, DESCRIPTION, TOOL_NAME } from './messages.js';
export { VERSION } from './version.js';
/** Whether an output is an error result (the check did not finish) rather than the API's result. */
export function isErrorResult(output) {
    return (typeof output === 'object' &&
        output !== null &&
        'error' in output &&
        !('status' in output) &&
        typeof output.error === 'object' &&
        output.error !== null);
}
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
export function emailValidationTool(options = {}) {
    const { description, ...checkerOptions } = options;
    // the key lives only inside this checker (a private field), never on the tool object
    const checker = new Checker(checkerOptions);
    return tool({
        description: description ?? DESCRIPTION,
        // no validator: the AI SDK passes the model's arguments on as they are, and `execute` checks them (an argument
        // error from the SDK would quote the arguments, an address, back in its message)
        inputSchema: jsonSchema(structuredClone(ARGS_SCHEMA)),
        async execute(input, options) {
            const email = input?.email;
            // error results are fresh copies, so an app that edits one in place never changes the next
            if (typeof email !== 'string')
                return structuredClone(INVALID_ARGUMENTS);
            const outcome = await checker.check(email, options?.abortSignal);
            return outcome.ok ? outcome.result : structuredClone(outcome.error);
        },
        // a result reaches the model as JSON; an error result as an error, so a failed check never reads as a verdict
        // (a plain JSON copy, as the AI SDK makes of every output it sends). `ai` 6 and 7 pass `{ toolCallId, input,
        // output }`; `ai` 5 (outside the supported range) passed the output itself, which is taken as is rather than
        // handing the model `null`.
        toModelOutput(options) {
            const output = typeof options === 'object' && options !== null && 'output' in options ? options.output : options;
            const value = JSON.parse(JSON.stringify(output ?? null));
            return isErrorResult(output) ? { type: 'error-json', value } : { type: 'json', value };
        },
    });
}
/**
 * The tool under its name, ready for `tools`: `{ validate_email: emailValidationTool(options) }`. Spread it to add
 * your own tools: `tools: { ...emailValidationTools(), ...myTools }`.
 */
export function emailValidationTools(options = {}) {
    return { [TOOL_NAME]: emailValidationTool(options) };
}
