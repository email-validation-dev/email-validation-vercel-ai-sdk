# email-validation.org tool for the Vercel AI SDK

`@email-validation/ai-sdk` is a tool for the [Vercel AI SDK](https://ai-sdk.dev/) (the `ai` package) that lets a
model check whether an email address can receive mail, with the [email-validation.org](https://email-validation.org/)
API. One address per call, built with the AI SDK's own `tool()` helper, so it works anywhere AI SDK tools do:
`generateText`, `streamText`, an agent, or your own loop.

The tool returns the API's result: one of five statuses (`valid`, `invalid`, `catch_all`, `unknown`, `disposable`),
the `reason`, the recommended `action` and the details (`did_you_mean`, `free_email`, `role_account`, …). Its
description tells the model when to call it, what each status means and that `unknown` is not `invalid`. When a check
does not finish (a wrong key, no credits, a timeout), the tool returns an error result instead of throwing;
`isErrorResult(result)` tells the two apart in your code.

The guide: https://email-validation.org/docs/guides/vercel-ai-sdk/

## Install

```bash
npm install @email-validation/ai-sdk ai
```

`ai` (6.x or 7.x) is a peer dependency: your app brings it. npm installs the official JavaScript SDK
(`@email-validation/sdk`) with the tool; the tool itself needs no `zod`. Node.js 24 or later; ESM only, with its
TypeScript types.

Create an API key on the [API keys page](https://email-validation.org/app/api-keys/) (the default "Validate
addresses" permission is enough) and set it in the environment as `EV_API_KEY`, never in code.

## Quick start

Try the tool on its own, the way the AI SDK calls it:

```js
import { emailValidationTool, isErrorResult } from '@email-validation/ai-sdk';

const validateEmail = emailValidationTool(); // reads EV_API_KEY
const result = await validateEmail.execute(
  { email: 'accepted@sandbox.email-validation.org' },
  { toolCallId: 'try-1', messages: [] },
);
if (isErrorResult(result)) console.log(result.error.code, result.error.message);
else console.log(result.status, result.reason);
```

This prints `valid accepted`. Addresses on `sandbox.email-validation.org` are free test addresses:
`<reason>@sandbox.email-validation.org` answers that reason (for example `no_mailbox@…` is `invalid`, `timeout@…` is
`unknown`), so you can try every status without spending credits.

## With a model

```js
import { generateText, stepCountIs } from 'ai';
import { emailValidationTools } from '@email-validation/ai-sdk';

const { text } = await generateText({
  model, // any model with tool calling, for example from @ai-sdk/anthropic or @ai-sdk/openai
  tools: emailValidationTools(), // { validate_email }, with the key from EV_API_KEY
  stopWhen: stepCountIs(3), // after the check, let the model answer
  prompt: 'Is accepted@sandbox.email-validation.org a real address?',
});
console.log(text);
```

`emailValidationTools()` is `{ validate_email: emailValidationTool() }`. Add your own tools beside it with
`tools: { ...emailValidationTools(), ...yourTools }`; `streamText` takes the same `tools`. On AI SDK 7,
`isStepCount(3)` is the new name of `stepCountIs(3)`.

## Options

`emailValidationTool(options)` and `emailValidationTools(options)` take:

| Option | Default | |
|---|---|---|
| `apiKey` | the `EV_API_KEY` environment variable | your key; missing, the tool refuses to build (`TypeError`) |
| `baseUrl` | `EV_BASE_URL`, else `https://api.email-validation.org` | `EU_BASE_URL` (`https://api-eu.email-validation.org`) for EU data residency; the same key works; set but empty or blank (`EV_BASE_URL=`), the tool refuses to build (`base_url_empty`), never the US default |
| `checkTimeout` | `10` | seconds the service may spend on a check (a whole number from 5 to 15) |
| `timeout` | `15` | seconds the tool waits for the whole answer; must be above `checkTimeout` |
| `fetch` | the global `fetch` | replaces the HTTP transport (a proxy, or a test's stub) |
| `description` | when to call it and what each status means | the tool's description for the model |

## Credits and privacy

Each completed check uses one credit of the account whose key the tool uses; `unknown` results, malformed addresses
and the sandbox test addresses are free. One attempt per call, no retries, no cache. The tool logs nothing, and the key
is never in a result, an error text or a printout of the tool. The AI SDK's telemetry, when something records it,
gets each tool call's input and result, so the address: a call with `telemetry: { recordInputs: false, recordOutputs:
false }` (AI SDK 7) leaves them out.

## Licence

MIT: see [LICENSE](LICENSE) (copyright Email Validation LLC).
