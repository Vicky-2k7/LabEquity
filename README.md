# LabEquity

**Who missed their turn?** A group can hand in a correct lab report even if one student never got to set the trigger. LabEquity records a missed skill, finds a viable turn and leaves verification to the instructor.

## Two-minute judge walkthrough

1. Select **Restart demo**. The records are fictional. Anika can use 14:00 or 15:00. Bala can only attend at 14:00. Dev needs 16:00 but the second scope is offline.
2. Compare the panels. The first-come method gives Anika 14:00 and fits one student. Matching moves her to 15:00 and gives Bala 14:00. Two students now fit the same two working hours.
3. Open **Why this slot?** and select Dev to inspect the blocked option. **Lab analytics** tests individual repairs and capacity extensions. Restore Scope 02 to cover all three. Simulate a fault or undo to check the result in reverse.
4. Click **Analyze a report** and enter a synthetic ID and “I missed the voltage measurement and can attend at 4 pm tomorrow”. Review the suggested skill and Day 2 time. Confirm the request. The student waits until a compatible slot exists. Add it manually or through analytics.
5. Only after observing practice, select **Verify**. Refresh to check persistence. Export a plain-text snapshot. A booking alone never increases the verified count.

## What makes this different

An ordinary sign-up sheet records a reservation. LabEquity tracks an unpractised task until observation and computes which single capacity change would help. Its comparison uses the same roster, verified hours and available equipment. An extra scheduled turn is an opportunity, not evidence of a learning gain.

## Architecture

~~~mermaid
flowchart LR
  A[Anonymous note] --> B[Local skill classification and time parser]
  B --> C[Human review]
  C --> D[Session in IndexedDB]
  D --> E[Availability graph]
  E --> F[Maximum matching]
  E --> G[First come]
  F --> H[Compare and simulate repairs]
  G --> H
  H --> I[Instructor verification]
  I --> D
~~~

- React, TypeScript and esbuild. No backend, remote API keys or build-time secrets.
- Local inverse-document-frequency weighted matching against three skill descriptions. A separate deterministic parser handles hour lists and simple ranges. Optional browser LanguageModel inference can resolve uncertain skill labels when available. Its output is restricted to an existing category. It cannot schedule or verify a student. Browser dictation may use an external voice provider.
- The matcher follows augmenting paths in a student–slot bipartite graph. Each request gets at most one slot. Verified slots and failed equipment are excluded. Matching maximizes cardinality, not lifelong fairness. The baseline takes the earliest compatible free hour in request order.
- Analytics reruns matching for each possible single repair and each candidate extra hour on a working scope. The displayed gains are independent. Only Apply changes the session.
- Local browser storage, one session, one undo level. Use synthetic IDs. No authentication, institutional integration or multi-user synchronization. Day 1 and Day 2 are abstract teaching days with one-hour starts from 14:00 to 17:00. Scopes are interchangeable. English is the primary interface. Hindi and Telugu intake hints and keywords are partial.

## Build, deploy and test

Node 24. Run npm ci then npm run build. Open LabEquity.html or serve dist/index.html. Vercel configuration uses npm run build and dist. For tests install Chromium and set CHROME to its executable path before npm test.

The test harness compares all 512 possible three-by-three availability graphs with exhaustive search. Browser tests cover equipment faults, analytics, confirmation, verification, reload, undo, cancellation, export, day-two intake and a 360px viewport. Real microphone access, installed generative-model inference and screen-reader usability have not been verified.

## AI-assisted development log and competition disclosure

ChatGPT assisted with designing the original matching prototype, implementing the reviewer walkthrough, adding the local classifier and testing against exhaustive matching. This is a pre-event baseline. Disclose existing functionality to CODEATHON judges. Potential onsite work includes shared instructor sessions, instrument-specific requirements and long-term fairness metrics. Claim only extensions actually built during the event.

## Free on-device generation and optional storage

Select Prepare evidence, review it, then Generate with free AI. This uses a browser worker, Transformers.js 3.8.1 and SmolLM2-135M-Instruct MHA Q4 (https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX-MHA). About 205 MB downloads initially. No model API credentials. Use HTTPS or localhost, not a file URL. The download hosts see network metadata. The model is small and may invent details. Never rely on a draft for a decision. Quick draft falls back to a labelled template if browser AI is absent.

EditionRelay hosts the shared snapshot endpoint. Private recovery codes contain an AES-GCM key and deletion capability. Keep the code private. No account recovery or expiry. New encrypted snapshots go to Supabase. Authentication uses possession of the random recovery code, without personal accounts. The server and recovery token must both pass PostgreSQL row security checks. Old codes use the original private Blob store. For a separate deployment replace the placeholder in EditionRelay/schema.sql with the SHA256 hex digest of a new random server secret, apply once in a fresh project and set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SNAPSHOT_ACCESS (the secret) on the server. Update the allowed origins and shared API URL. Do not expose credentials. Use synthetic examples only. Local integration tests use fixtures. This is an AI-assisted prototype, not a verified institutional deployment.
