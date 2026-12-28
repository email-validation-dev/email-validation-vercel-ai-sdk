export const TOOL_NAME = 'validate_email';
export const DESCRIPTION = 'Checks whether one email address can receive mail, with the email-validation.org API. ' +
    'Call it when you need to know if a specific address is real and deliverable: before you send to it, store it ' +
    'or tell the user it is fine, or when the user asks you to verify an address. One address per call; check only ' +
    'the addresses the user gave or asked about, and do not check the same address twice in one task (each ' +
    'completed check uses one credit of the email-validation.org account whose API key this tool was configured ' +
    'with; unknown results are free).\n' +
    'It returns JSON with `status` (one of five), `reason` (why), `action` (what to do: send, send_with_caution, ' +
    'remove or retry_later) and details such as `did_you_mean` (a suggested correction for a likely typo).\n' +
    'Statuses:\n' +
    '- valid: the mail server accepts mail for this address, so mail sent to it should arrive. Still read `action`: a ' +
    'valid address with a warning reason (for example spamtrap or complainer) has action remove.\n' +
    '- invalid: mail sent to this address will not arrive (`reason` says why, for example no_mailbox or ' +
    'invalid_syntax).\n' +
    '- catch_all: the domain accepts mail for every address, so this particular mailbox cannot be confirmed.\n' +
    '- unknown: no definite answer this time (for example the mail server did not respond). This is NOT invalid: ' +
    'the address may well be fine. Say it could not be confirmed, and that checking again later often succeeds.\n' +
    '- disposable: a throwaway address from a temporary-mail service.\n' +
    'If the tool returns an `error` object instead, the address was NOT checked: tell the user the check failed and ' +
    'why, and never guess or invent a status.';
export const EMAIL_DESCRIPTION = 'The one email address to check, exactly as the user gave it, for example jane@example.com. ' +
    'One address per call.';
/**
 * The tool's argument as the JSON Schema a chat model receives: one required string, `email`. The AI SDK sends it to
 * the model as is (`jsonSchema()`, no validator of its own), so the tool checks the argument itself before it sends
 * anything: a model's call without one string `email` gets {@link INVALID_ARGUMENTS}.
 */
export const ARGS_SCHEMA = {
    type: 'object',
    properties: {
        email: { type: 'string', description: EMAIL_DESCRIPTION },
    },
    required: ['email'],
};
export function payload(code, message, extra) {
    return {
        error: {
            code,
            message,
            address_checked: false,
            can_retry: extra.canRetry,
            retry_after_seconds: extra.retryAfterSeconds ?? null,
            http_status: extra.httpStatus ?? null,
            request_id: extra.requestId ?? null,
        },
    };
}
function wait(seconds, fallback) {
    if (seconds === null)
        return fallback;
    return `Wait ${seconds} second${seconds === 1 ? '' : 's'} before checking again.`;
}
const MAY_HAVE_BEEN_USED = 'The request may still have reached the service and used a credit. Do not repeat it by yourself.';
// an answer that could not be read (a redirect, a non-JSON body, a 200 that is not a result) may come after the check
// was made and charged, as a timeout or a lost connection may
const UNREADABLE = `The API gave an answer this tool could not read, so the address was not checked. ${MAY_HAVE_BEEN_USED}`;
/** True when `text` holds 12 or more characters of the key in a row: such a value is never kept. */
export function sharesKey(text, key) {
    const run = 12;
    if (key.length < run)
        return key !== '' && text.includes(key);
    for (let i = 0; i + run <= key.length; i++)
        if (text.includes(key.slice(i, i + run)))
            return true;
    return false;
}
/** A request id of our shape (`req_` and 22 letters or digits), else null. */
export function requestIdOf(value, key) {
    return typeof value === 'string' && /^req_[0-9A-Za-z]{22}$/.test(value) && !sharesKey(value, key) ? value : null;
}
/** Our own fixed text per error code (never the API's message, never the key or the address). */
export function fromError(error, timeoutSeconds, key = '') {
    const code = error.code;
    const retryAfter = error.retryAfterS;
    let text;
    let retry;
    switch (code) {
        case 'timeout':
            text =
                `No answer within ${timeoutSeconds} seconds, so the address was not checked; this says nothing about ` +
                    `whether it can receive mail. ${MAY_HAVE_BEEN_USED}`;
            retry = false;
            break;
        case 'connection_error':
            text =
                'The email-validation.org API could not be reached, so the address was not checked; this says nothing ' +
                    `about whether it can receive mail. ${MAY_HAVE_BEEN_USED}`;
            retry = false;
            break;
        case 'unauthorized':
            text =
                'The API key was refused (wrong or revoked), so the address was not checked. The developer must set a ' +
                    'valid key; retrying will not help.';
            retry = false;
            break;
        case 'insufficient_credits':
            text =
                'The email-validation.org account has no credits left, so the address was not checked and nothing was ' +
                    'charged. Credits must be added in the dashboard; retrying will not help until then.';
            retry = false;
            break;
        case 'forbidden':
            text =
                'This API key or account may not validate addresses (for example the key lacks the ' +
                    '"Validate addresses" permission), so the address was not checked. Retrying will not help.';
            retry = false;
            break;
        case 'rate_limited':
        case 'abuse_throttled':
            text = `Too many checks in a short time, so the address was not checked. ${wait(retryAfter, 'Wait a little before checking again.')}`;
            retry = true;
            break;
        case 'key_daily_cap':
            text =
                'This API key has reached its daily limit of checks, so the address was not checked. The limit resets ' +
                    'the next day; retrying today will not help.';
            retry = false;
            break;
        case 'service_unavailable':
        case 'upstream_capacity':
            text = `The service is busy or briefly unavailable, so the address was not checked. ${wait(retryAfter, 'Try again later.')}`;
            retry = true;
            break;
        case 'internal_error':
            text = 'The API had an internal error, so the address was not checked. Try again later.';
            retry = true;
            break;
        case 'invalid_request':
        case 'length_required':
        case 'payload_too_large':
            text = 'The API refused the request as malformed, so the address was not checked.';
            retry = false;
            break;
        case 'unexpected_response':
            text = UNREADABLE;
            retry = false;
            break;
        default:
            text = `The API answered with an error (${code}), so the address was not checked.`;
            retry = false;
    }
    return payload(code, text, {
        canRetry: retry,
        httpStatus: error.status || null,
        requestId: requestIdOf(error.requestId, key),
        retryAfterSeconds: retryAfter,
    });
}
/**
 * A 200 answer that is not a validation result (status 200, code unexpected_response). A shared constant: hand out
 * `structuredClone(NOT_A_RESULT)`, never the object itself.
 */
export const NOT_A_RESULT = payload('unexpected_response', UNREADABLE, {
    canRetry: false,
    httpStatus: 200,
});
/** The model's call had no one string `email`. A shared constant: hand out `structuredClone(INVALID_ARGUMENTS)`. */
export const INVALID_ARGUMENTS = payload('invalid_arguments', 'The tool takes one argument, `email`: the address to check, as a string. Nothing was checked.', { canRetry: false });
/**
 * One address and nothing around it: no link, list, display name or other text. At most 64 ASCII
 * characters before the @; behind it no sign but `-` and `.`.
 */
const ADDRESS = /^[A-Za-z0-9!$%&'*+.=^_`{|}~-]{1,64}@[^\s!-,/:-@[-`{-~]+\.[^\s.!-,/:-@[-`{-~]{2,}$/u;
/** What no address holds: all but the signs of ASCII, letters, marks and digits that show, and a dot inside a word. */
const HIDDEN = /[^!-~\u00b7\u30fb\p{L}\p{M}\p{N}]|\p{Default_Ignorable_Code_Point}/u;
/** The one address in `value`, without spaces around it; null for any other text, which is never sent. */
export function oneAddress(value) {
    const text = value.trim();
    return text.length <= 254 && !HIDDEN.test(text) && ADDRESS.test(text) ? text : null;
}
/**
 * The `email` string is not one address ({@link oneAddress}): nothing was sent. The text never repeats it. A shared
 * constant: hand out `structuredClone(NOT_AN_ADDRESS)`.
 */
export const NOT_AN_ADDRESS = payload('not_an_address', 'The `email` value is not one email address (for example it is empty, a link, a list of addresses or other text), ' +
    'so nothing was checked and nothing was charged. Pass exactly one address, as the user gave it.', { canRetry: false });
