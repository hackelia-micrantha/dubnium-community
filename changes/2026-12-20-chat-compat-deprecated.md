# Deprecated Chat Completions Compatibility Adapter

Status: experimental
Content: informative
Canonical source: this file
Generated: no

Date: 2026-12-20

## Summary

Publish a deprecated Chat Completions compatibility slice alongside the canonical OpenAI Responses API. `POST /v1/chat/completions` remains a thin adapter over the same canonical execution path. It is non-streaming and text-only. The existing `/v1/responses` contract, profiles, examples, and conformance coverage remain intact.

The canonical alias is `apex`. `supervisor` is accepted only as deprecated compatibility and resolves to `apex`.

## Scope

### Gateway behavior

- Add `/v1/chat/completions` alongside `/v1/responses`; do not remove or alter the Responses profiles, examples, or operations.
- Accept `messages` with system, developer, user, and assistant roles and string or text-part content.
- Require each message's `role` and `content`, constrain roles to the documented chat roles, and constrain content to a string or `text` parts.
- Accept `max_tokens` or `max_completion_tokens`, `temperature`, `top_p`, and `stop`.
- Serialize chat turns into canonical `input` and caller instructions after the gateway's immutable policy.
- Return an OpenAI-shaped `chat.completion` with one choice and a sanitized `dubnium` extension.
- Return `Deprecation: true`, a `Link` header to `/v1/responses`, and a `Warning` header.
- Reject streaming, tools, structured output, logprobs, `n`, and other chat-only fields before backend dispatch with `501 not_implemented`.
- Reject unknown fields with `400 unsupported_field` and non-text content with `400 unsupported_content`.
- Reject chat-shaped `messages` and `max_tokens` on `/v1/responses` with `capability_mismatch`.
- Advertise `chat_completions` in the local alias capabilities.

### Public contract

- Document Chat Completions as deprecated and non-streaming/text-only in `spec/supervisor-gateway-v1alpha.md`.
- Add optional `canonical_model`, `contract_version`, and `requested_alias`
  to `DubniumResponseMetadata`; include authority and optional lineage in chat
  responses while excluding routing state and specialist backend names.
- Add `chat_completions` to `AliasCapabilities` and `CapabilityRequirements`.
- Add chat request/response/example schemas and chat examples alongside the
  Responses examples.
- Add `max_completion_tokens` to the chat request schema.
- Update the OpenAPI chat operation to JSON-only, document 501, and remove the SSE response.
- Remove the catalogued streaming metadata example from the Chat Completions operations.
- Add conformance assertions for chat 501, absent chat tools/response_format, and absent chat SSE; replace the upstream chat-path absence assertion with presence.
- Keep `/v1/responses` streaming and the canonical `ResponseCreatedEvent`/`StreamDubniumMetadata` contract unchanged.

### Conformance

- Update `conformance/service-bundles.json` to the non-streaming/text-only slice.
- Keep negative examples for unsupported chat tools/response_format, Responses structured output, invalid alias, and unsupported contract version.
- Do not add a schema-valid streaming example as a positive example; streaming is a documented 501, not a supported positive path.

## Compatibility

These changes are experimental and additive for the deprecated adapter. They do not promote Chat Completions to a stable or complete OpenAI-compatible contract.

Chat Completions streaming, tool calls, structured output, logprobs, and other chat-only features remain unsupported. A future extension requires a reviewed contract revision and conformance cases.

## Security

- All examples are synthetic.
- Private provider endpoints, credentials, backend identifiers, prompts, routing heuristics, and specialist contents are excluded from the public bundle.
- Response metadata is sanitized to logical aliases and trusted execution status.
- The adapter MUST NOT expose a second execution or authorization policy.
- Memory content remains evidence and does not grant execution authority.

## Provenance

The transport behavior was reviewed against the private implementation snapshot through the established disclosure boundary. Private repository names, source commits, module paths, and implementation issue coordinates are intentionally omitted from this public change record.

The public specifications, schemas, examples, and conformance catalog are independently reviewable from this repository and do not require private source access.

Related: implementation plan `docs/plans/2026-12-20-chat-compat-deprecated.md`; prior public service contract change #11.