# Supervisor / LLM Gateway v1alpha

Status: experimental
Content: normative
Canonical source: this file
Generated: no

## 1. Scope and wire protocol

The OpenAI Responses API is the normative wire protocol for Gateway requests,
responses, function-call items, and server-sent events. This profile does not
redefine OpenAI's request or response schema. It defines only the bounded
Dubnium extension and service-specific guarantees.

The packaged executable is
`supervisor-gateway = dubnium_supervisor_gateway.lineage_app:main`. The public
service endpoints are `GET /healthz`, `GET /v1/models`, and `POST
/v1/responses`. `POST /v1/chat/completions` is a deprecated Dubnium/Sage
compatibility adapter; it is non-streaming and text-only in this slice.

The canonical machine-readable artifacts are:

- `schemas/v1alpha/supervisor-gateway.schema.json`;
- `api/supervisor-gateway/v1alpha/openapi.json`;
- examples under `examples/supervisor-gateway-v1alpha/`;
- the bundle entry in `conformance/service-bundles.json`.

## 2. Deployment and authority boundary

The current service does not enforce inbound authentication. A deployment
MUST bind it to a trusted local boundary or place it behind authenticated
ingress.

Caller metadata MUST NOT be treated as trusted identity unless deployment
policy explicitly enables that behavior.

Model and specialist output is proposal-only. A consumer MUST NOT infer tool,
deployment, memory-write, host-control, or policy authority from a successful
response. Function calls are untrusted proposals. This profile forwards
function definitions and returned `function_call` items but MUST NOT execute
them; forwarding does not authorize another component to execute one.

## 3. Logical model declaration

`GET /v1/models` returns the configured logical alias rather than a private
provider or model path. Its Dubnium extension declares contract version
`dubnium.llm-gateway.v1`, logical-alias status, and the current capability
posture: Responses streaming and non-executing function tools enabled; deprecated
non-streaming/text-only Chat Completions adapter enabled; Chat Completions
streaming, tools, structured output, and deterministic seed disabled; sampling
parameters `temperature` and `top_p`; supervisor-specialist topology;
local-only privacy class; and resolved-execution evidence.

Private provider endpoints, credentials, and backend identifiers MUST NOT
appear in the model declaration.

## 4. Responses profile and capability negotiation

`POST /v1/responses` accepts the OpenAI Responses request shape, including
`model` and `input`. The model MUST exactly match the configured logical
alias. Unsupported contract versions and unavailable requested capabilities
MUST be rejected before backend dispatch.

The gateway forwards the Responses `tools` definitions unchanged to its
configured local backend. The backend's `function_call` output items are
relayed unchanged as untrusted proposal data. The gateway MUST NOT invoke a
function or treat a returned call as authorization.

The profile does not advertise structured output or deterministic seeds.
Requests requiring those capabilities MUST be rejected. llama.cpp-specific
`extra_params.chat_template_kwargs.enable_thinking` is accepted as a bounded
deployment extension; it is not part of the OpenAI Responses API.

## 5. Chat Completions (deprecated compatibility)

`POST /v1/chat/completions` is a deprecated Dubnium/Sage compatibility adapter. `/v1/responses` is canonical. The adapter MUST use the same validation, routing, memory/specialist orchestration, execution, and metadata path; it MUST NOT define a second execution or authorization policy.

`model` MUST match a configured logical alias. `apex` is canonical; `supervisor` is accepted only as deprecated compatibility and resolves to `apex`. A chat response echoes the requested alias and includes canonical/requested alias metadata.

The current slice is non-streaming and text-only. It accepts `messages` (system/developer/user/assistant with string or text-part content), `max_tokens` or `max_completion_tokens`, `temperature`, `top_p`, and `stop`. Each message MUST include `role` and `content`; `role` MUST be `system`, `developer`, `user`, or `assistant`. `content` MUST be a string or an array of `text` content parts. Tool roles and non-text content parts are rejected as `unsupported_content`. System/developer content becomes caller instructions after the gateway's immutable policy. Multiple user/assistant turns are serialized into canonical `input` with role prefixes.

`stream` MUST be false or absent; `true` returns `501 not_implemented`. `tools`, `tool_choice`, `response_format`, logprobs, `n`, and other chat-only fields are rejected before backend dispatch with `501 not_implemented`; unknown fields return `400 unsupported_field`; non-text content returns `400 unsupported_content`. `/v1/responses` rejects chat-shaped `messages` and `max_tokens` so it cannot be used as an undocumented second chat path.

Successful responses include `Deprecation: true`, a `Link` header to `/v1/responses`, and a `Warning` header. Errors include the same headers and the normalized `dubnium` envelope, including `retryable`. Responses include a sanitized `dubnium` extension with contract version, canonical/requested aliases, memory, specialist, authority, execution, and optional lineage. The object contains only public metadata fields; routing, private backend identifiers, and specialist backend names are excluded.

## 6. Memory context

Supported memory modes are `off` and `read-only`.

When read-only memory is enabled, the gateway requires an actor plus a
workspace or project scope. Retrieved memory is injected as untrusted evidence
beneath gateway policy.

The response reports whether memory was disabled, unavailable, used, empty,
or reduced.

## 7. Specialist requests

A specialist request requires a non-empty `kind` and `input.prompt`.

The current implementation truncates the selected prompt to 2,000 characters
before delegation; it does not reject an otherwise valid longer prompt solely
for length.

Unsupported or disabled specialists are rejected before model backend
dispatch. Public specialist metadata MUST NOT expose private backend
identifiers.

## 8. Trusted execution and lineage

Every successful non-streaming response includes gateway-authored execution
identity with contract version, requested alias, resolved route identity,
bounded sampling data, fallback chain, and execution steps. The response's
top-level `model` is the requested logical alias. Caller-supplied or
backend-supplied Dubnium execution metadata MUST be replaced or removed.

For streaming responses, trusted Dubnium metadata is attached to the
`response` object in the standard `response.created` event. Backend model
identity is rewritten to the logical alias and backend-authored Dubnium
metadata is removed.

When a material specialist delegation is selected or completed, the gateway
emits a lineage object linking request, supervisor execution, specialist
invocation, and synthesis. When no specialist delegation occurs, lineage MAY
be absent.

## 9. Errors and streaming

Errors use the normalized Dubnium envelope with code, message, type, contract
version, and retryable status.

Streaming uses standard named Responses events and JSON data payloads. The
gateway relays sanitized events and preserves terminal Responses events such
as `response.completed`, `response.failed`, or `response.incomplete`. It does
not emit or require the Chat Completions `[DONE]` marker.

Invalid requests return `400`; oversized bodies `413`; unsupported media types
`415`; unavailable required dependencies `503`; unimplemented chat-only
features in the deprecated adapter return `501 not_implemented`.

Backend failures MUST NOT intentionally expose private backend response text,
model paths, provider endpoints, or exception details.

## 10. Compatibility and threat assumptions

The OpenAI Responses API defines the wire-level compatibility surface. The
Dubnium profile is experimental and has no compatibility guarantee; its
in-place revision retains the identifier `dubnium.llm-gateway.v1` because no
compatibility commitment exists. The deprecated Chat Completions adapter is
non-streaming and text-only; accepting chat streaming, tool calls, structured
output, or other chat-only features is a compatibility extension that requires
a reviewed contract revision and conformance cases.

Implementers MUST account for alias confusion, capability smuggling, forged
identity, prompt injection, untrusted function definitions and arguments,
backend metadata spoofing, specialist backend disclosure, lineage spoofing,
private model-name leakage, and untrusted streaming chunks.

Conformance validates the public profile only. It does not certify model
safety, output quality, or deployment security.
