## v5.13.1 — Stage 07 generation fix

- Fixed invalid example JSON in `FINANCE_SYSTEM` (leading-dot numeric notation and structurally inconsistent example).
- Validated example now uses the same finance validator as generated responses.
- Added limited syntax-only recovery for malformed JSON in Gemini and OpenRouter stage 07 responses.
- Added conservative fallback when optional assetAdvice is missing or below minimum length.
- Preserved financial calculations, report schema, project persistence and account/credit handling.
- Added `TESTY_V5131_FINANCE_JSON_FIX.mjs` regression/integration checks.
