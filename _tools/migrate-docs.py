#!/usr/bin/env python3
"""Migrate Pin docs to ICM structure with frontmatter"""
import os
import re
from pathlib import Path

MIGRATIONS = {
    # Learning system
    'docs/02_LEARNING_SCIENCE.md': ('_factory/learning/science.md', 'learning', 'learning'),
    'docs/03_BEHAVIORAL_DESIGN.md': ('_factory/learning/behavioral-design.md', 'learning', 'learning'),
    'docs/06_PERSONAL_LEARNER_MODEL.md': ('_factory/learning/learner-model.md', 'learning', 'learning'),
    'docs/07_ADAPTIVE_LEARNING_ENGINE.md': ('_factory/learning/adaptive-engine.md', 'learning', 'learning'),
    'docs/11_ASSESSMENT_SYSTEM.md': ('_factory/learning/assessment.md', 'learning', 'learning'),
    'docs/25_IDENTITY_RECONCILIATION.md': ('_factory/learning/identity-reconciliation.md', 'learning', 'learning'),
    'docs/26_APPROVED_POLICY_SPRINT.md': ('_factory/learning/policy-sprint.md', 'learning', 'learning'),
    'docs/27_BEHAVIORAL_ASSESSMENT.md': ('_factory/learning/behavioral-assessment.md', 'learning', 'learning'),
    'docs/28_FSRS_CANDIDATE.md': ('_factory/learning/fsrs-candidate.md', 'learning', 'learning'),
    'docs/29_FSRS_ACCEPTANCE.md': ('_factory/learning/fsrs-acceptance.md', 'learning', 'learning'),
    'docs/34_UNIFIED_LEARNING_SYSTEM_V2.md': ('_factory/learning/unified-system.md', 'learning', 'learning'),
    'docs/37_LEARNER_INTELLIGENCE.md': ('_factory/learning/learner-intelligence.md', 'learning', 'learning'),
    'docs/38_ADAPTIVE_JOURNEYS.md': ('_factory/learning/adaptive-journeys.md', 'learning', 'learning'),
    'docs/39_PRACTICAL_EXPERIENCE.md': ('_factory/learning/practical-experience.md', 'learning', 'learning'),

    # Content production
    'docs/04_LANGUAGE_KNOWLEDGE_GRAPH.md': ('_factory/content/language-graph.md', 'content', 'content'),
    'docs/05_FREQUENCY_LEXICON.md': ('_factory/content/frequency-lexicon.md', 'content', 'content'),
    'docs/08_EXERCISE_SPECIFICATION.md': ('_factory/content/exercise-spec.md', 'content', 'content'),
    'docs/09_CONTENT_PIPELINE.md': ('_factory/content/content-pipeline.md', 'content', 'content'),
    'docs/10_ELEVENLABS_AUDIO_PIPELINE.md': ('_factory/content/audio-pipeline.md', 'content', 'content'),
    'docs/30_STARTER_CONTENT_ENGINE.md': ('_factory/content/starter-content.md', 'content', 'content'),
    'docs/31_RECONSTRUCT.md': ('_factory/content/reconstruct.md', 'content', 'content'),
    'docs/33_CONTEXT_PRODUCTION.md': ('_factory/content/context-production.md', 'content', 'content'),

    # Technical
    'docs/01_PRODUCT_REQUIREMENTS.md': ('_factory/technical/requirements.md', 'technical', 'technical'),
    'docs/12_UI_UX_SPECIFICATION.md': ('_factory/technical/ui-spec.md', 'technical', 'technical'),
    'docs/13_TECHNICAL_ARCHITECTURE.md': ('_factory/technical/architecture.md', 'technical', 'technical'),
    'docs/14_DATABASE_SCHEMA.md': ('_factory/technical/database-schema.md', 'technical', 'technical'),
    'docs/15_ACCEPTANCE_TESTS.md': ('_factory/technical/acceptance-tests.md', 'technical', 'technical'),
    'docs/16_EVALUATION_PROTOCOL.md': ('_factory/technical/evaluation-protocol.md', 'technical', 'technical'),
    'docs/17_DEVELOPMENT_ROADMAP.md': ('_factory/technical/roadmap.md', 'technical', 'technical'),
    'docs/20_UI_DECISION_ADDENDUM.md': ('_factory/technical/ui-decisions.md', 'technical', 'technical'),
    'docs/36_UNIFIED_RUNTIME.md': ('_factory/technical/runtime.md', 'technical', 'technical'),
    'docs/40_MAIN_CONSOLIDATION.md': ('_factory/technical/consolidation.md', 'technical', 'technical'),

    # Corpus references
    'docs/19_CORPUS_SOURCE_REGISTER.md': ('pipelines/01_corpus/references/source-register.md', 'reference', 'corpus'),
    'docs/32_ADAPTIVE_CORPUS_FOUNDATION.md': ('pipelines/01_corpus/references/corpus-foundation.md', 'reference', 'corpus'),
    'docs/32_CORPUS_FRONTIER.md': ('pipelines/01_corpus/references/corpus-frontier.md', 'reference', 'corpus'),
    'docs/32_SUBTITLE_CENSUS.md': ('pipelines/01_corpus/references/subtitle-census.md', 'reference', 'corpus'),

    # Content references
    'docs/30_STARTER_CONTENT_ENGINE.md': ('pipelines/02_content/references/starter-content.md', 'reference', 'content'),
    'docs/31_RECONSTRUCT.md': ('pipelines/02_content/references/reconstruct.md', 'reference', 'content'),
    'docs/33_CONTEXT_PRODUCTION.md': ('pipelines/02_content/references/context-production.md', 'reference', 'content'),
    'docs/08_EXERCISE_SPECIFICATION.md': ('pipelines/02_content/references/exercise-spec.md', 'reference', 'content'),

    # Runtime references
    'docs/12_UI_UX_SPECIFICATION.md': ('pipelines/03_runtime/references/ui-spec.md', 'reference', 'runtime'),
    'docs/20_UI_DECISION_ADDENDUM.md': ('pipelines/03_runtime/references/ui-decisions.md', 'reference', 'runtime'),
    'docs/36_UNIFIED_RUNTIME.md': ('pipelines/03_runtime/references/runtime-spec.md', 'reference', 'runtime'),
    'docs/39_PRACTICAL_EXPERIENCE.md': ('pipelines/03_runtime/references/practical-experience.md', 'reference', 'runtime'),

    # Historical
    'docs/21_ENGINEERING_CHECKPOINT.md': ('_factory/_archive/milestones/21_checkpoint.md', 'milestone', 'archive'),
    'docs/22_V0_RECONCILIATION.md': ('_factory/_archive/milestones/22_reconciliation.md', 'milestone', 'archive'),
    'docs/23_LOCAL_MILESTONE.md': ('_factory/_archive/milestones/23_milestone.md', 'milestone', 'archive'),
    'docs/24_LOCAL_ENGINEERING.md': ('_factory/_archive/milestones/24_engineering.md', 'milestone', 'archive'),
}

def add_frontmatter(content, source, doc_type, layer):
    """Add YAML frontmatter to document"""
    # Extract title from first heading
    title_match = re.search(r'^#\s+(.+)$', content, re.MULTILINE)
    title = title_match.group(1) if title_match else 'Untitled'

    frontmatter = f"""---
type: {doc_type}
layer: {layer}
source: {source}
status: active
---

"""
    return frontmatter + content

def migrate_doc(source_path, dest_path, doc_type, layer):
    """Migrate a single document with frontmatter"""
    source = Path(source_path)
    dest = Path(dest_path)

    if not source.exists():
        print(f"⚠️  Skip {source} (not found)")
        return False

    # Read content
    with open(source, 'r', encoding='utf-8') as f:
        content = f.read()

    # Add frontmatter
    new_content = add_frontmatter(content, str(source), doc_type, layer)

    # Write to destination
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print(f"✓ {source} -> {dest}")
    return True

def main():
    print("Migrating Pin documentation to ICM structure...\n")

    migrated = []
    skipped = []

    # Track already processed to handle duplicates
    processed = set()

    for source, (dest, doc_type, layer) in MIGRATIONS.items():
        # Skip duplicates (some docs copied to multiple locations)
        key = f"{source}:{dest}"
        if key in processed:
            continue
        processed.add(key)

        if migrate_doc(source, dest, doc_type, layer):
            migrated.append(dest)
        else:
            skipped.append(source)

    print(f"\n✓ Migrated {len(migrated)} documents")
    if skipped:
        print(f"⚠️  Skipped {len(skipped)} documents (not found)")

    return len(migrated)

if __name__ == '__main__':
    count = main()
    exit(0 if count > 0 else 1)
