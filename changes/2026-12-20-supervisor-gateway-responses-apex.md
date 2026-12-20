# Supervisor gateway Responses profile and APEX alias

Status: experimental
Content: normative
Canonical source: this file
Generated: no
Compatibility: breaking
Contracts: spec/supervisor-gateway-v1alpha.md, api/supervisor-gateway/v1alpha/openapi.json, schemas/v1alpha/supervisor-gateway.schema.json, conformance/service-bundles.json

## Behavior

The supervisor gateway public contract moves from the Chat Completions-shaped profile to an OpenAI Responses API wire profile at `POST /v1/responses`. The logical model alias is renamed from `supervisor` to `apex`.

The profile advertises non-executing function tools (`tools: true`) and forwards function definitions and returned `function_call` output items as untrusted proposals. The gateway MUST NOT execute tool calls. Structured output and deterministic seed remain unavailable.

Streaming uses named Responses events. Trusted Dubnium metadata is attached to the `response.created` event response payload; backend model identity is rewritten to the logical alias and backend-authored Dubnium metadata is removed.

## Compatibility and migration

This is a breaking experimental change. Existing clients must migrate:

- model alias: `supervisor` -> `apex` (exact logical alias match required);
- endpoint: `POST /v1/chat/completions` -> `POST /v1/responses`;
- request shape: Responses `input`/`tools` profile instead of chat `messages`/chat-only fields;
- response/stream shape: Responses response/events; Dubnium streaming metadata is carried on `response.created` (not a separate chat metadata event).

The Dubnium contract version identifier remains `dubnium.llm-gateway.v1` because the profile has no compatibility commitment; consumers must still treat this revision as migration-sensitive.

## Security and authority

Tool calls remain proposal-only and MUST NOT be treated as execution authority. The gateway does not enforce inbound authentication and must remain on a trusted local boundary or behind authenticated ingress. Private backend identifiers, provider endpoints, credentials, and backend error details must not be exposed.

## Evidence

Updated canonical schema/OpenAPI/spec, positive and negative example fixtures, and the `supervisor-gateway-v1alpha` conformance bundle (including operation coverage and OpenAPI assertions for `/v1/responses` and absence of `/v1/chat/completions`).
