# Pīn — Product and System Flowcharts

> **Make the Chinese you know usable.**

Aligned with [pin-vision.md](pin-vision.md) 1.2 and [pin-spec.md](pin-spec.md) 0.4. The changes from the version supplied by the owner are listed at the end.

Pīn is a greenfield adaptive Mandarin learning environment that helps learners convert studied language into durable, independently usable knowledge. These diagrams describe the proposed mature product, its behavioral design, learning mechanisms, content pipeline and technical architecture. They do not require all features to be implemented in the MVP.

## 1. Master Product Architecture

```mermaid
flowchart TD
    A[Pīn] --> B[Personal knowledge model]
    B --> C[Adaptive Learning Engine]
    C --> D[Daily Training]
    C --> E[Immersion]
    C --> F[Language Lab]
    C --> G[Challenges]
    D --> H[Remember]
    D --> I[Understand]
    E --> I
    E --> J[Apply]
    F --> K[Connect]
    G --> J
    H --> L[Learning Evidence]
    I --> L
    J --> L
    K --> L
    L --> M[Update personal knowledge model]
    M --> C
    L --> N[My Chinese: Progress]
```

The personal knowledge model connects every learning experience. Progress in listening influences sentence practice, vocabulary retrieval and immersion recommendations.

## 2. Complete Learner Journey

```mermaid
flowchart TD
    A[Open Pīn] --> B{First visit?}
    B -->|Yes| C[Discover what Pīn does]
    C --> D[Sample challenge: a demo sentence outside all content banks]
    D --> F{Bring existing vocabulary? From V2}
    F -->|Yes| G[Import vocabulary]
    F -->|No| H[Placement: the same words in writing and by ear]
    G --> H
    H --> I[Create initial learner profile]
    I --> J[First personalized session]
    J --> K[Optional weekly plan]
    K --> L[Today]
    B -->|No| M{Unfinished session?}
    M -->|Yes| N[Resume exact position]
    M -->|No| L
    L --> O[Start training: one recommended session]
    L -.-> P[Explore tab: optional focus areas]
    O --> Q[Practice, with Finish now always available]
    P --> Q
    N --> Q
    Q --> R[Session review]
    R --> S[Save evidence]
    S --> T[One line on what comes next]
    T --> U[Finish or practice more]
```

**Design principle:** demonstrate Pīn's educational value before asking learners to commit to a routine.

## 3. Daily Adaptive Learning Loop

```mermaid
flowchart TD
    A[Start daily training] --> B[Read learner history]
    B --> C[Build personalized session]
    C --> D[Warm-up with familiar material]
    D --> E[Present meaningful challenge]
    E --> F[Record first response]
    F --> G{Response outcome}
    G -->|Correct without help| H[Increase contextual difficulty]
    G -->|Correct with help| I[Reinforce independently]
    G -->|Incorrect| J[Investigate: existing evidence, at most one follow-up item]
    G -->|Not sure| K[Provide scaffolded instruction]
    J --> L[Select relevant practice]
    K --> L
    I --> L
    L --> M[Explain and practice]
    M --> N[Changed-context challenge]
    H --> N
    N --> O[Record immediate result]
    O --> P{Session budget remaining?}
    P -->|Yes| E
    P -->|No| Q[Session summary]
    Q --> R[Schedule delayed retrieval]
    R --> S[Save progress]
    S --> T[Natural stopping point]
```

The session adapts to performance instead of forcing every learner through identical exercises. Follow-up items here are practice. The word probe is reserved for placement, first looks and checks, where no feedback is given until the set ends.

## 4. Investigation and Targeted Training Engine

```mermaid
flowchart TD
    A[Comprehension challenge] --> B{Understood without help?}
    B -->|Yes| C[Try a different context]
    B -->|No, unsure or with help| D[Look up existing evidence in the knowledge model]
    D --> E{Enough evidence to choose practice?}
    E -->|No| F[One follow-up item that changes one thing]
    E -->|Yes| J{Useful practice opportunity?}
    F --> J
    J -->|Known in writing, missed by ear| L[Listening and dictation]
    J -->|Missed in writing| K[Character and meaning practice]
    J -->|Pattern missed| M[Contrastive examples]
    J -->|Can read it but not build it| N[Sentence construction]
    J -->|Still unclear| O[Guided comprehension with the reveal]
    K --> P[Targeted instruction]
    L --> P
    M --> P
    N --> P
    O --> P
    P --> Q[New example: an unseen sentence with the same pattern]
    C --> Q
    Q --> R{Understood independently?}
    R -->|Yes| S[Schedule delayed check]
    R -->|No| T[Provide additional support]
    T --> U{Difficulty limit reached?}
    U -->|No| P
    U -->|Yes| V[Schedule future practice]
```

The system does not need to establish the psychological cause of an error. It only needs enough evidence to select potentially useful practice. It looks at evidence it already has first, and asks at most one follow-up item, never a set of probes after each miss.

## 5. Personal Language Knowledge Model

```mermaid
flowchart TD
    A[My Chinese: Personal knowledge model]
    A --- B[Vocabulary: Words and meanings]
    A --- C[Phonology: Sounds and tones]
    A --- D[Grammar: Constructions]
    A --- E[Context: Transfer evidence]
    A --- F[Production: Sentence building]
    A --- G[Comprehension: Reading and listening]
    B -.- C
    C -.- D
    D -.- E
    E -.- F
    F -.- G
    G -.- B
```

The model represents interconnected evidence rather than isolated lesson completion. Each language component can have several independent forms of evidence. In the implementation, the nodes are words and constructions; sentences reference the nodes they use, and constructions list their prerequisites. The links in this diagram are illustrative.

### 5.1. Example: Evidence for a Vocabulary Item

```mermaid
flowchart TD
    A["Vocabulary: 学校"] --> B[Written recognition]
    A --> C[Spoken recognition]
    A --> D[Meaning retrieval]
    A --> E[Written construction]
    A --> F[Contextual understanding]
    B --> G[Evidence history]
    C --> G
    D --> G
    E --> G
    F --> G
    G --> H[Memory scheduling]
    G --> I[Practice selection]
    G --> J[Progress reporting]
```

Knowing how a word is written does not automatically establish that the learner can recognize it by ear or use it independently. V0 records written recognition, spoken recognition, dictation and use in sentences. Meaning recall (producing the meaning rather than choosing it) is not in V0.

## 6. Behavioral Design Architecture

```mermaid
flowchart TD
    A[Activation: Begin immediately] --> B[Curiosity: Discover interesting meaning]
    B --> C[Challenge: Attempt manageable difficulty]
    C --> D[Discovery: Uncover relationships through feedback]
    D --> E[Competence: Apply knowledge in another example]
    E --> F[Closure: Finish naturally]
    F --> G[Anticipation: Meaningful reason to return]
    G --> H[Return with stronger knowledge]
    H --> A
```

### 6.1. Behavioral Recovery and Difficulty Regulation

```mermaid
flowchart TD
    A[Learner returns] --> B{Previous experience}
    B -->|Regular practice| C[Continue normal progression]
    B -->|Long absence| D[Short familiar refresher]
    B -->|Frequent mistakes| E[Reduce difficulty and scaffold]
    B -->|Consistent success| F[Introduce richer contexts]
    B -->|Limited time| G[Stop anytime: work is saved and reviewed]
    C --> H[Personalized training]
    D --> H
    E --> H
    F --> H
    G --> H
    H --> I{Continue learning?}
    I -->|Yes| J[Additional optional practice]
    I -->|No| K[Save and finish]
    J --> K
    K --> L[Next recommended session]
```

No punishment for absence, mandatory review backlog or forced continuation.

## 7. Long-Term Educational Progression

```mermaid
flowchart TD
    A[Previously studied Chinese] --> B[Retrieve words and meanings]
    B --> C[Recognize written and spoken forms]
    C --> D[Understand short sentences]
    D --> E[Manipulate grammatical constructions]
    E --> F[Construct meaningful sentences]
    F --> G[Understand unfamiliar contexts]
    G --> H[Read stories and follow dialogues]
    H --> I[Understand longer connected speech]
    I --> J[Explore authentic Chinese material]
    J --> K[Discover new language]
    K --> L[Acquire new vocabulary and patterns]
    L --> B
```

The learner can continue developing new knowledge and applying it in richer contexts. The progression is interconnected rather than a rigid sequence of proficiency levels.

## 8. Adaptive Immersion Engine

```mermaid
flowchart TD
    A[Personal knowledge model] --> B[Identify accessible vocabulary and grammar]
    B --> C[Retrieve compatible content]
    C --> D[Stories]
    C --> E[Dialogues]
    C --> F[Everyday texts]
    C --> G[Listening passages]
    D --> H[Select appropriate material]
    E --> H
    F --> H
    G --> H
    H --> I[Learner attempts comprehension]
    I --> J{Assistance needed?}
    J -->|No| K[Independent comprehension response]
    J -->|Yes| L[Progressive assistance]
    L --> M[Word meaning]
    M --> N[Sentence structure]
    N --> O[Full explanation if needed]
    O --> P[Supported comprehension]
    K --> Q[Record evidence]
    P --> Q
    Q --> R[Recommend related training]
    R --> S[Select next immersion content]
```

The objective is to make immersion accessible without automatically translating everything.

## 9. Content Production System

```mermaid
flowchart TD
    A[Curriculum and language objectives] --> B[Draft language components]
    B --> C[Vocabulary]
    B --> D[Grammar constructions]
    B --> E[Sentence families]
    B --> F[Dialogue templates]
    C --> G[Compatibility rules]
    D --> G
    E --> G
    F --> G
    G --> H[Generate candidate content]
    H --> I[Automated validation]
    I --> J{Validation passed?}
    J -->|No| K[Correct content]
    K --> I
    J -->|Yes| L[Native language review]
    L --> M{Approved?}
    M -->|No| K
    M -->|Yes| N[Assign content partitions by sentence family]
    N --> O[Training bank]
    N --> P[Progress-check bank]
    N --> Q[Research holdout bank: later]
    O --> R[Exercise generator]
    P --> S[Assessment engine]
    Q --> T[Future effectiveness evaluation]
```

The content repository is independent of the interface. Approved language components can support multiple exercises without repeatedly rewriting the same instructional material.

## 10. ElevenLabs Audio Production Pipeline

```mermaid
flowchart TD
    A[Approved Mandarin text] --> B[Audio generation queue: build time only]
    B --> C[Select model and voice]
    C --> D[ElevenLabs API]
    D --> E[Generated audio]
    E --> F[Automated screening: speech recognition match, duration, loudness, risk flags]
    F --> G[Native speaker review: every clip in V0 and V1, sampled batches from V2]
    G --> H{Pronunciation and naturalness approved?}
    H -->|No| I[Change the input text or settings]
    I --> D
    H -->|Yes| J[Attach metadata: model, voice, input hash, plan]
    J --> K[Compress and cache by input hash]
    K --> L[Versioned audio library]
    L --> M[Vocabulary exercises]
    L --> N[Listening exercises]
    L --> O[Dictation]
    L --> P[Dialogues and immersion]
    Q[Independent native recordings: V3] --> R[External listening benchmarks]
    V[Learner reports a clip: from V1] --> G
```

Generate once and reuse. The learning application makes no synthesis requests during playback. ElevenLabs documents pronunciation controls only for English, so a wrong reading is usually fixed by changing the input text, for example by adding context.

## 11. Assessment and Evidence Architecture

```mermaid
flowchart TD
    A[Learner response] --> B[Immutable answer event]
    B --> C[First attempt status]
    B --> D[Correctness]
    B --> E[Assistance used]
    B --> F[Content exposure]
    B --> G[Modality and task type]
    B --> H[Time and context]
    C --> I[Evidence classification]
    D --> I
    E --> I
    F --> I
    G --> I
    H --> I
    I --> J{Practice or assessment?}
    J -->|Practice| K[Instructional evidence]
    J -->|Assessment| L{Independent and eligible?}
    L -->|No| M[Limited evidence]
    L -->|Yes| N[Independent performance evidence]
    K --> O[Adapt training]
    M --> O
    N --> O
    N --> P[Update progress report]
    O --> Q[Personal knowledge model]
```

Immediate practice success must never be confused with retained learning or independently demonstrated transfer.

## 12. Application Navigation

```mermaid
flowchart TD
    A[Pīn] --> B[Today]
    A --> C[Explore]
    A --> D[My Chinese]
    B --> B1[One primary button: Resume, Placement, Check or Start training]
    B --> B4[Session review at the end of every session]
    C --> C2[Language Lab: Vocabulary, Listening, Sentence Lab]
    C --> C4[Challenges: from V1]
    C --> C1[Immersion: from V2]
    D --> D1[Words: written and spoken results]
    D --> D2[Learning evidence]
    D --> D3[Practice history]
    D --> D4[Settings: weekly plan, import and export]
```

| Destination | Purpose |
| --- | --- |
| Today | Recommended session |
| Explore | Independent learning |
| My Chinese | Personal progress |

Three primary destinations keep the application simple despite a sophisticated underlying learning system. Today never offers a menu: short on time is handled by Finish now, which saves and reviews what was done.

## 13. Complete Technical Architecture

```mermaid
flowchart TD
    A[Application interface] --> B[Session controller]
    B --> C[Adaptive learning engine]
    C --> D[Personal learner model]
    C --> E[Content repository]
    C --> F[Memory scheduler]
    C --> G[Assessment engine]
    D --> H[Evidence processor]
    E --> I[Exercise generator]
    F --> J[FSRS retrieval scheduling]
    G --> K[Assessment selection]
    H --> L[Event log]
    I --> B
    J --> C
    K --> B
    M[Content production tools] --> E
    N[ElevenLabs generation pipeline] --> O[Audio asset library]
    O --> I
    L --> P[Local database]
    D --> P
    E --> P
    P --> Q[Backup and restore]
    P --> R[Offline functionality]
    P --> S[Optional future synchronization]
```

## 14. Development Roadmap

```mermaid
flowchart TD
    A[Freeze product vision] --> B[Specify ideal learning experience]
    B --> C[Define scalable architecture]
    C --> D[Content schemas and validator]
    C --> E[Evidence and learner model]
    C --> F[Design system]
    C --> G[ElevenLabs audio benchmark]
    D --> H[Approved prototype content]
    E --> I[Adaptive training policy]
    G --> J[Audio production pipeline]
    H --> K[Complete vertical slice: V0]
    I --> K
    J --> K
    F --> K
    K --> L[Daily training experience: V0]
    L --> M[Language Lab: V0]
    M --> O[Independent challenges: V1]
    O --> N[Immersion: V2]
    N --> P[Integrate complete product]
    P --> Q[Technical and linguistic QA]
    Q --> R[Release candidate]
    R --> S[Future learner evaluation]
    S --> T[Evidence-driven refinement]
```

## 15. Everything Combined

```mermaid
flowchart TD
    A[Input: Existing Chinese knowledge] --> B[Personal knowledge model]
    B --> C[Remember]
    B --> D[Understand]
    B --> E[Connect]
    B --> F[Apply]
    B --> G[Immerse]
    B --> H[Transfer]
    C --> I[Independent performance evidence]
    D --> I
    E --> I
    F --> I
    G --> I
    H --> I
    I --> J[Outcome: Increasingly independent Mandarin use]
    J --> K[Continuously learn, adapt and progress]
    K --> B
```

The personal knowledge model maintains evidence, relationships and learning history. Independent performance evidence relies on eligible unfamiliar examples and delayed reassessment.

---

## Scope and Limitations

These diagrams represent the proposed mature architecture, not an instruction to implement everything in the MVP. The adaptive rules, navigation structure and behavioral sequences are design decisions that remain open to refinement. Educational effectiveness and ElevenLabs Mandarin audio quality still require validation.

---

## Changes from the version supplied by the owner

| Diagram | Change | Reason |
| --- | --- | --- |
| All | "Personal language model" renamed "personal knowledge model" | One term across the documents, and it avoids implying an AI model |
| 2 | The "Select learning objectives" step was removed. Import is marked V2. The sample challenge uses a demo sentence outside the content banks. "Explore independently" is shown as optional. | The objectives step adds a choice without anything defined that it changes. Import needs the audio server. A demo built from bank content would spoil first looks. |
| 3, 4 | The investigation looks up existing evidence first and asks at most one follow-up item. "Probe" is no longer used for practice items. | A set of probes after every miss is the continuous testing and diagnosis the vision rejects. Practice items come with feedback, so they can't be probes. |
| 5, 5.1 | Notes on what the implementation stores | Keeps the diagram consistent with the spec |
| 6.1, 12 | "Quick practice" and "Daily reflection" were removed from Today. Limited time is handled by Finish now, and reflection is the session review. Settings moved under My Chinese. | Today keeps one button, as the guided path requires |
| 9 | Partitions are assigned by sentence family. The holdout bank is marked as later. | Prevents near-duplicate leaks. Matches the vision. |
| 10 | Added screening, the input-text fix, metadata and caching by hash, sampled review from V2, and learner reports from V1 | Matches vision §5 |
| 14 | Challenges come before Immersion, and versions are marked | Matches the release table |
