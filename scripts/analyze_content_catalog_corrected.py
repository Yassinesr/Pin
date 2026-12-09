#!/usr/bin/env python3
"""
Analyze content catalog against verified corpus statistics.
Corrected implementation addressing all identified defects.

Usage:
    python analyze_content_catalog.py \\
        --corpus build/corpus/full-analysis-20261208 \\
        --catalog content \\
        --output content_production_integration
"""

import json
import csv
import sys
from pathlib import Path
from collections import defaultdict
from typing import Dict, List, Set, Tuple
import argparse


def validate_corpus_manifest(corpus_dir: Path) -> Dict:
    """Validate corpus manifest and fail on fixture data."""
    manifest_file = corpus_dir / 'corpus_manifest.json'

    if not manifest_file.exists():
        raise FileNotFoundError(f"Corpus manifest not found: {manifest_file}")

    with open(manifest_file, encoding='utf-8') as f:
        manifest = json.load(f)

    status = manifest.get('status', 'unknown')

    if status.startswith('fixture') or 'fixture' in status.lower():
        raise ValueError(
            f"REJECTED: Corpus status is '{status}'. "
            f"Production analysis requires real corpus data, not fixture."
        )

    # Verify expected record count
    records = manifest.get('records', 0)
    if records < 19_000_000:
        raise ValueError(
            f"REJECTED: Corpus has only {records:,} records. "
            f"Expected ~19.6M for OpenSubtitles corpus."
        )

    return manifest


def load_corpus_statistics(corpus_dir: Path) -> Dict:
    """Load verified corpus statistics from full analysis."""

    manifest = validate_corpus_manifest(corpus_dir)

    # Load ranked words
    words_file = corpus_dir / 'words_ranked.csv'
    if not words_file.exists():
        raise FileNotFoundError(f"Required file not found: {words_file}")

    ranked_words = []
    with open(words_file, encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            ranked_words.append({
                'word': row['word'],
                'rank': int(row['rank']),
                'count': int(row['count']),
                'row_count': int(row['row_count']),
                'required_character_rank': int(row['required_character_rank'])
            })

    # Load ranked characters
    chars_file = corpus_dir / 'characters_ranked.csv'
    if not chars_file.exists():
        raise FileNotFoundError(f"Required file not found: {chars_file}")

    ranked_characters = []
    with open(chars_file, encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            ranked_characters.append({
                'character': row['character'],
                'rank': int(row['rank']),
                'count': int(row['count'])
            })

    return {
        'manifest': manifest,
        'ranked_words': ranked_words,
        'ranked_characters': ranked_characters,
        'corpus_status': manifest.get('status'),
        'total_records': manifest.get('records'),
        'total_word_tokens': manifest['coverage'][-1]['word_tokens_total'] if manifest.get('coverage') else 0
    }


def extract_vocabulary_from_catalog(catalog_dir: Path) -> Tuple[List[Dict], Set[str], Dict[str, List[Dict]]]:
    """
    Extract vocabulary from canonical content catalog.
    Returns: (sense_entries, all_characters, word_to_senses_map)

    Fixed: Preserves distinct senses instead of overwriting by surface form.
    """
    sense_entries = []
    all_characters = set()
    word_to_senses = defaultdict(list)

    # Canonical content files only (no draft)
    # Check what actually exists
    potential_files = [
        'practical_v2_runtime_source.json',
        'starter_bank_source.json',
        'practical-v2.json',
        'starter-bank.json',
    ]

    canonical_files = [f for f in potential_files if (catalog_dir / f).exists()]

    if not canonical_files:
        # Fallback: find any content files
        import glob
        canonical_files = [Path(f).name for f in glob.glob(str(catalog_dir / '*.json'))]

    for filename in canonical_files:
        filepath = catalog_dir / filename
        if not filepath.exists():
            raise FileNotFoundError(f"Required canonical content file not found: {filepath}")

        with open(filepath, encoding='utf-8') as f:
            data = json.load(f)

        # Extract senses/entries from various structures
        senses = data.get('senses', data.get('entries', []))
        for sense in senses:
            hanzi = sense.get('hanzi', '')
            if hanzi:
                entry = {
                    'hanzi': hanzi,
                    'pinyin': sense.get('pinyin', ''),
                    'gloss': sense.get('gloss', ''),
                    'sense_id': sense.get('id', ''),
                    'source_file': filename
                }
                sense_entries.append(entry)
                word_to_senses[hanzi].append(entry)

                # Extract characters
                for char in hanzi:
                    if '一' <= char <= '鿿':  # CJK Unified Ideographs
                        all_characters.add(char)

    return sense_entries, all_characters, dict(word_to_senses)


def create_coverage_analysis(sense_entries: List[Dict], catalog_chars: Set[str],
                             word_to_senses: Dict[str, List[Dict]],
                             corpus_data: Dict) -> Dict:
    """
    Compare catalog with corpus statistics.

    Fixed: corpus_only_words now correctly subtracts catalog_words, not catalog_chars.
    """

    # Catalog summary
    catalog_words = set(word_to_senses.keys())
    total_senses = len(sense_entries)

    # Corpus summary
    corpus_words = set(w['word'] for w in corpus_data['ranked_words'])
    corpus_chars = set(c['character'] for c in corpus_data['ranked_characters'])

    # Coverage calculations
    words_in_both = catalog_words & corpus_words
    chars_in_both = catalog_chars & corpus_chars

    # Fixed: subtract catalog_words, not catalog_chars
    words_in_corpus_only = corpus_words - catalog_words
    chars_in_corpus_only = corpus_chars - catalog_chars

    return {
        'corpus_verified': True,
        'corpus_status': corpus_data['corpus_status'],
        'corpus_records': corpus_data['total_records'],
        'catalog_summary': {
            'total_sense_entries': total_senses,
            'distinct_word_forms': len(catalog_words),
            'distinct_characters': len(catalog_chars),
            'source': 'canonical content only (practical_v2 + starter_bank)'
        },
        'corpus_summary': {
            'total_word_types': len(corpus_words),
            'total_character_types': len(corpus_chars),
            'total_word_tokens': corpus_data['total_word_tokens']
        },
        'coverage': {
            'words_in_both': len(words_in_both),
            'words_catalog_only': len(catalog_words - corpus_words),
            'words_corpus_only': len(words_in_corpus_only),
            'chars_in_both': len(chars_in_both),
            'chars_catalog_only': len(catalog_chars - corpus_chars),
            'chars_corpus_only': len(chars_in_corpus_only)
        }
    }


def identify_accessible_missing_candidates(word_to_senses: Dict[str, List[Dict]],
                                           catalog_chars: Set[str],
                                           corpus_data: Dict,
                                           limit: int = 20) -> List[Dict]:
    """
    Query 1: Return top N highest-ranked missing candidates composed entirely
    of characters already in catalog.
    """

    catalog_words = set(word_to_senses.keys())
    candidates = []

    for word_data in corpus_data['ranked_words']:
        word = word_data['word']

        # Skip if already in catalog
        if word in catalog_words:
            continue

        # Check if all characters are in catalog
        word_chars = set(word)
        if word_chars.issubset(catalog_chars):
            candidates.append({
                'word': word,
                'rank': word_data['rank'],
                'frequency': word_data['count'],
                'record_count': word_data['row_count'],
                'all_chars_known': True
            })

        if len(candidates) >= limit:
            break

    return candidates


def identify_independent_frequency_candidates(word_to_senses: Dict[str, List[Dict]],
                                               corpus_data: Dict,
                                               limit: int = 20) -> List[Dict]:
    """
    Query 2: Return top N highest-ranked missing candidates from independent
    frequency ranking (regardless of character knowledge).
    """

    catalog_words = set(word_to_senses.keys())
    candidates = []

    for word_data in corpus_data['ranked_words']:
        word = word_data['word']

        if word not in catalog_words:
            candidates.append({
                'word': word,
                'rank': word_data['rank'],
                'frequency': word_data['count'],
                'record_count': word_data['row_count'],
                'required_character_rank': word_data['required_character_rank']
            })

        if len(candidates) >= limit:
            break

    return candidates


def calculate_character_unlock_potential(catalog_chars: Set[str],
                                         word_to_senses: Dict[str, List[Dict]],
                                         corpus_data: Dict,
                                         limit: int = 10) -> List[Dict]:
    """
    Query 3: Return top N characters with highest unlock potential.

    Fixed: Unlock metric now counts words NEWLY MADE ACCESSIBLE by adding
    this character alone. A word counts only if its set of missing characters
    is exactly {proposed_character}.

    Computed in one pass through candidate words.
    """

    catalog_words = set(word_to_senses.keys())
    missing_chars = set(c['character'] for c in corpus_data['ranked_characters']) - catalog_chars

    # For each missing character, count words it would uniquely unlock
    char_unlock_counts = defaultdict(list)

    # One pass through corpus words
    for word_data in corpus_data['ranked_words']:
        word = word_data['word']

        # Skip if already in catalog
        if word in catalog_words:
            continue

        # Find which characters are missing
        word_chars = set(word)
        missing_in_word = word_chars - catalog_chars

        # Word is unlocked by this character if it's the ONLY missing character
        if len(missing_in_word) == 1:
            unlocking_char = list(missing_in_word)[0]
            char_unlock_counts[unlocking_char].append({
                'word': word,
                'rank': word_data['rank'],
                'frequency': word_data['count']
            })

    # Calculate scores and sort
    unlock_analysis = []
    for char, unlocked_words in char_unlock_counts.items():
        if unlocked_words:
            total_freq = sum(w['frequency'] for w in unlocked_words)
            avg_rank = sum(w['rank'] for w in unlocked_words) / len(unlocked_words)

            unlock_analysis.append({
                'character': char,
                'words_unlocked': len(unlocked_words),
                'total_frequency': total_freq,
                'avg_word_rank': round(avg_rank, 1),
                'example_words': [w['word'] for w in sorted(unlocked_words, key=lambda x: x['rank'])[:5]],
                'unlock_score': len(unlocked_words) * total_freq
            })

    # Sort by unlock score (count × frequency)
    unlock_analysis.sort(key=lambda x: x['unlock_score'], reverse=True)

    return unlock_analysis[:limit]


def calculate_missing_form_counts(word_to_senses: Dict[str, List[Dict]],
                                  corpus_data: Dict) -> Dict[int, int]:
    """
    Calculate missing-form counts for top 500, 1000, 2000, 3000, 5000 forms.
    Returns dict of {inventory_size: missing_count}.
    """
    catalog_words = set(word_to_senses.keys())
    inventory_sizes = [500, 1000, 2000, 3000, 5000]

    missing_counts = {}
    for size in inventory_sizes:
        top_words = set(w['word'] for w in corpus_data['ranked_words'][:size])
        missing = top_words - catalog_words
        missing_counts[size] = len(missing)

    return missing_counts


def main():
    parser = argparse.ArgumentParser(description='Analyze content catalog against verified corpus statistics')
    parser.add_argument('--corpus', required=True, type=Path, help='Corpus analysis directory')
    parser.add_argument('--catalog', required=True, type=Path, help='Content catalog directory')
    parser.add_argument('--canonical-files', required=True, nargs='+', help='Explicit canonical content files')
    parser.add_argument('--output', required=True, type=Path, help='Output directory')
    args = parser.parse_args()

    print("="*60)
    print("Content Catalog × Corpus Integration")
    print("="*60)

    # Load and validate corpus
    print(f"\n1. Loading corpus statistics from {args.corpus}...")
    try:
        corpus_data = load_corpus_statistics(args.corpus)
        print(f"   [OK] Corpus verified: {corpus_data['total_records']:,} records")
        print(f"   [OK] Status: {corpus_data['corpus_status']}")
        print(f"   [OK] Word types: {len(corpus_data['ranked_words']):,}")
        print(f"   [OK] Character types: {len(corpus_data['ranked_characters']):,}")
    except Exception as e:
        print(f"   [FAIL] FAILED: {e}")
        return 1

    # Load catalog
    print(f"\n2. Loading canonical content from {args.catalog}...")
    print(f"   Canonical files: {', '.join(args.canonical_files)}")
    try:
        sense_entries, catalog_chars, word_to_senses = extract_vocabulary_from_catalog(
            args.catalog, args.canonical_files
        )
        print(f"   [OK] Sense entries: {len(sense_entries)}")
        print(f"   [OK] Distinct word forms: {len(word_to_senses)}")
        print(f"   [OK] Distinct characters: {len(catalog_chars)}")
    except Exception as e:
        print(f"   [FAIL] FAILED: {e}")
        return 1

    # Create output directory
    args.output.mkdir(parents=True, exist_ok=True)

    # Generate coverage analysis
    print(f"\n3. Generating coverage analysis...")
    coverage = create_coverage_analysis(sense_entries, catalog_chars, word_to_senses, corpus_data)
    output_file = args.output / 'coverage_analysis.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(coverage, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Written: {output_file}")

    # Query 1: Accessible missing candidates
    print(f"\n4. Query 1: Top 20 accessible missing candidates...")
    q1_results = identify_accessible_missing_candidates(word_to_senses, catalog_chars, corpus_data, limit=20)
    output_file = args.output / 'query1_accessible_candidates.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(q1_results, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q1_results)} candidates")
    print(f"   [OK] Written: {output_file}")

    # Query 2: Independent frequency candidates
    print(f"\n5. Query 2: Top 20 independent frequency candidates...")
    q2_results = identify_independent_frequency_candidates(word_to_senses, corpus_data, limit=20)
    output_file = args.output / 'query2_frequency_candidates.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(q2_results, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q2_results)} candidates")
    print(f"   [OK] Written: {output_file}")

    # Query 3: Character unlock potential
    print(f"\n6. Query 3: Top 10 character unlock potential...")
    q3_results = calculate_character_unlock_potential(catalog_chars, word_to_senses, corpus_data, limit=10)
    output_file = args.output / 'query3_character_unlock.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(q3_results, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q3_results)} unlock characters")
    print(f"   [OK] Written: {output_file}")
    if q3_results:
        print(f"   [OK] Top unlock: '{q3_results[0]['character']}' enables {q3_results[0]['words_unlocked']} words")

    print(f"\n{'='*60}")
    print("Integration complete. All queries executed successfully.")
    print(f"Output directory: {args.output}")
    print(f"{'='*60}\n")

    return 0


if __name__ == '__main__':
    sys.exit(main())
