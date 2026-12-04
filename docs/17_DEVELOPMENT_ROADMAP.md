# Development roadmap and gates

Version 1.0 | 2026-12-04 | Implementation baseline

```mermaid
flowchart TD
 A[Owner infrastructure choices] --> B[Rights-cleared corpus and schemas]
 A --> C[UI system and local storage]
 B --> D[Seed content and audio benchmark]
 B --> E[Evidence and adaptive engine]
 C --> F[First complete vertical slice]
 D --> F
 E --> F
 F --> G[Technical and linguistic QA]
 G --> H{Trials authorized?}
 H -->|Yes| I[Small feasibility pilot and refinement]
 H -->|No| J[Simulations and expert review; educational gate open]
 I --> K[Owner expansion decision]
 J --> K
 K --> L[Language Lab, Immersion, Challenges expansion]
 L --> M[Release readiness and further evaluation]
```

| Gate | Deliverable | Exit criteria |
|---|---|---|
| G0 | Accounts + deployment smoke test | Owner-owned accounts, secrets, staging, connectivity, budget; no paid activation without approval |
| G1 | Corpus/lexicon + schema | Source rights confirmed, reproducible corpus fixture, validators pass, seed approved |
| G2 | Audio benchmark + batch | Native review, licensing and technical checks pass; generation can run alongside G3 |
| G3 | Learning mechanism | Event reducer, exercises, scheduler, simulation, family split, deterministic selection |
| G4 | First full experience | Responsive guest→practice→transfer→resume→delayed check; optional sync, storage and QA pass |
| G-E | Early evaluation | Trials only if authorized; otherwise unresolved educational gate, explicit owner expansion decision |
| G5 | Expansion | Full modules added incrementally, content quality and repeated review |
| G6 | Release candidate | Security/privacy/accessibility, offline/sync, approved content, store requirements if native |

No schedule estimates promised. Development phases may overlap but do not bypass release gates. First seed 80–100, first full content around 500 provisional. Do not implement all mature features before evaluation opportunity. Corpus output determines expansion size. Deployment and docs are not evidence of efficacy.
