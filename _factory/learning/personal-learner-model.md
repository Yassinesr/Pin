# Personal learner model

Version 1.0 | 2026-12-04 | Implementation baseline

## Event contract
```ts
interface AnswerEvent {
 id:string; profileId:string; deviceId:string; deviceSeq:number; sessionId:string;
 itemId:string; itemVersion:string; contentRelease:string; familyId:string;
 mode:'practice'|'placement'|'first_look'|'check'; task:string; targetIds:string[];
 occurredAt:string; receivedAt?:string; response:unknown;
 outcome:'correct'|'incorrect'|'not_sure'|'skipped'|'technical_failure';
 firstAttempt:boolean; hintLevel:0|1|2|3; replayCount:number;
 recordingId?:string; speakerId?:string; previouslyHeardRecording?:boolean;
 previouslyHeardSpeaker?:boolean; retryOf?:string; elapsedMs?:number;
}
```

Events append-only for normal learning. Corrections are separate events referencing originals; privacy deletion is an authorized exception. Only first unassisted eligible retrieval responses update corresponding FSRS card. Hints, retries, skips, playback failures and ambiguous items cannot masquerade as independent evidence. Preserve outcome counts per target/sense/modality, last evidence date, unique family count, repeated item exposure, scheduled card status. Inferences are conservative selection hints, not diagnosis.

## States
Unobserved → introduced → observed → demonstrated (default: two unassisted correct opportunities on different days and distinct appropriate items) → refresh due. A wrong answer adds evidence and may schedule practice; it does not erase history. Distinguish recent successes from lifetime totals. For placement matched pairs: both, written only, spoken only, neither; incomplete pairs excluded. Pair counts reported exactly. Support reversed modality asymmetry and floor/ceiling learners.

## Replay and merge
Reducer must be pure and deterministic for same ordered events, content and config version. Stable per-device sequence, UUID IDs, server receipt timestamp; canonical order specified in 13. Recompute affected cards when older events arrive. No unsupported claim of chronological precision when clocks conflict. Local profile data partitioned by account, with separate guest namespace. On migration ask whether to merge; verify ownership and preserve IDs. Never silently merge unrelated accounts.

## Outcome preservation
Not sure is an explicit outcome, separately counted and displayed neutrally. Valid uncertainty remains in attempted denominators, not correct numerators; never label it incorrect. Eligible practice retrieval may map to Again. Probes use mode `first_look` in addition to placement and check; no partial-set adaptive or scheduling updates. Restore required first-look evidence before isolated-word practice. See 22.
