#!/usr/bin/env python3
"""
Analyze content catalog against verified corpus statistics.
Final corrected implementation.

Usage:
    python analyze_content_catalog_final.py \\
        --corpus build/corpus/full-analysis-20261208 \\
        --catalog content \\
        --canonical-files starter_bank_source.json \\
        --output build/corpus/content_integration
"""

import json
import csv
import sys
from pathlib import Path
from collections import defaultdict
from typing import Dict, List, Set, Tuple
import argparse


def validate_corpus_manifest(corpus_dir: Path) -> Dict:
    """Validate exact corpus snapshot integrity."""
    manifest_file = corpus_dir / 'corpus_manifest.json'

    if not manifest_file.exists():
        raise FileNotFoundError(f"Corpus manifest not found: {manifest_file}")

    with open(manifest_file, encoding='utf-8') as f:
        manifest = json.load(f)

    # Verify exact snapshot
    expected_source = "FradSer/OpenSubtitles-en-zh-cn-20m"
    expected_revision = "41f084d8b7e481d376ecfede6b4ab815272e62ac"
    expected_records = 19628420
    expected_file_hash = "1b7f1f64ace1cf8fe9b9ff5953efbb9bb6ae3857ace6ced08fe4db5e056d6d4d"

    source = manifest.get('source', '')
    revision = manifest.get('revision', '')
    records = manifest.get('records', 0)
    file_hash = list(manifest.get('input_files', {}).values())[0] if manifest.get('input_files') else ''

    if source != expected_source or revision != expected_revision:
        raise ValueError(
            f"REJECTED: Corpus snapshot mismatch.\n"
            f"Expected: {expected_source} @ {expected_revision}\n"
            f"Got: {source} @ {revision}"
        )

    if records != expected_records:
        raise ValueError(
            f"REJECTED: Record count mismatch. Expected {expected_records:,}, got {records:,}"
        )

    if file_hash != expected_file_hash:
        raise ValueError(
            f"REJECTED: File hash mismatch."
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


def extract_vocabulary_from_catalog(catalog_dir: Path, canonical_files: List[str]) -> Tuple[List[Dict], Set[str], Dict[str, List[Dict]]]:
    """Extract vocabulary from explicit canonical content files."""

    if not canonical_files:
        raise ValueError("No canonical content files specified.")

    sense_entries = []
    all_characters = set()
    word_to_senses = defaultdict(list)

    for filename in canonical_files:
        filepath = catalog_dir / filename

        if not filepath.exists():
            raise FileNotFoundError(f"Required canonical file not found: {filepath}")

        with open(filepath, encoding='utf-8') as f:
            data = json.load(f)

        # Extract senses/entries
        senses = data.get('senses', data.get('entries', []))

        for sense in senses:
            hanzi = sense.get('hanzi', sense.get('word', ''))
            if hanzi:
                entry = {
                    'hanzi': hanzi,
                    'pinyin': sense.get('pinyin', ''),
                    'gloss': sense.get('gloss', sense.get('meaning', '')),
                    'sense_id': sense.get('id', ''),
                    'source_file': filename,
                    'status': sense.get('status', 'unreviewed')  # Fixed: default to unreviewed
                }
                sense_entries.append(entry)
                word_to_senses[hanzi].append(entry)

                # Extract characters
                for char in hanzi:
                    if '一' <= char <= '鿿':
                        all_characters.add(char)

    return sense_entries, all_characters, dict(word_to_senses)


def create_coverage_analysis(sense_entries: List[Dict], catalog_chars: Set[str],
                             word_to_senses: Dict[str, List[Dict]],
                             corpus_data: Dict) -> Dict:
    """Compare catalog with corpus statistics."""

    catalog_words = set(word_to_senses.keys())
    total_senses = len(sense_entries)

    corpus_words = set(w['word'] for w in corpus_data['ranked_words'])
    corpus_chars = set(c['character'] for c in corpus_data['ranked_characters'])

    words_in_both = catalog_words & corpus_words
    chars_in_both = catalog_chars & corpus_chars

    words_in_corpus_only = corpus_words - catalog_words  # Fixed
    chars_in_corpus_only = corpus_chars - catalog_chars

    return {
        'corpus_verified': True,
        'corpus_status': corpus_data['corpus_status'],
        'corpus_records': corpus_data['total_records'],
        'catalog_summary': {
            'total_sense_entries': total_senses,
            'distinct_word_forms': len(catalog_words),
            'distinct_characters': len(catalog_chars)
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
    """Query 1: Top N missing candidates with all characters known."""

    catalog_words = set(word_to_senses.keys())
    candidates = []

    for word_data in corpus_data['ranked_words']:
        word = word_data['word']

        if word in catalog_words:
            continue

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
    """Query 2: Top N missing candidates by independent frequency rank."""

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
    Query 3: Top N characters ranked primarily by newly accessible word count.
    Frequency weighting reported separately.
    """

    catalog_words = set(word_to_senses.keys())
    char_unlock_counts = defaultdict(list)

    # One pass through corpus words
    for word_data in corpus_data['ranked_words']:
        word = word_data['word']

        if word in catalog_words:
            continue

        word_chars = set(word)
        missing_in_word = word_chars - catalog_chars

        # Word unlocked if this is the ONLY missing character
        if len(missing_in_word) == 1:
            unlocking_char = list(missing_in_word)[0]
            char_unlock_counts[unlocking_char].append({
                'word': word,
                'rank': word_data['rank'],
                'frequency': word_data['count']
            })

    # Calculate scores: primary = count, secondary = frequency
    unlock_analysis = []
    for char, unlocked_words in char_unlock_counts.items():
        if unlocked_words:
            count = len(unlocked_words)
            total_freq = sum(w['frequency'] for w in unlocked_words)
            avg_freq = total_freq / count
            avg_rank = sum(w['rank'] for w in unlocked_words) / count

            unlock_analysis.append({
                'character': char,
                'words_unlocked': count,
                'avg_word_frequency': round(avg_freq, 1),
                'total_frequency': total_freq,
                'avg_word_rank': round(avg_rank, 1),
                'example_words': [w['word'] for w in sorted(unlocked_words, key=lambda x: x['rank'])[:5]]
            })

    # Sort primarily by words_unlocked, secondarily by total_frequency
    unlock_analysis.sort(key=lambda x: (x['words_unlocked'], x['total_frequency']), reverse=True)

    return unlock_analysis[:limit]


def calculate_missing_form_counts(word_to_senses: Dict[str, List[Dict]],
                                  corpus_data: Dict) -> Dict[int, int]:
    """Calculate missing-form counts for top 500, 1000, 2000, 3000, 5000."""

    catalog_words = set(word_to_senses.keys())
    inventory_sizes = [500, 1000, 2000, 3000, 5000]

    missing_counts = {}
    for size in inventory_sizes:
        top_words = set(w['word'] for w in corpus_data['ranked_words'][:size])
        missing = top_words - catalog_words
        missing_counts[size] = len(missing)

    return missing_counts


def main():
    parser = argparse.ArgumentParser(description='Analyze content catalog against verified corpus')
    parser.add_argument('--corpus', required=True, type=Path)
    parser.add_argument('--catalog', required=True, type=Path)
    parser.add_argument('--canonical-files', required=True, nargs='+')
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()

    print("="*60)
    print("Content Catalog × Corpus Integration")
    print("="*60)

    # Load corpus
    print(f"\n1. Loading corpus from {args.corpus}...")
    try:
        corpus_data = load_corpus_statistics(args.corpus)
        print(f"   [OK] Verified: {corpus_data['total_records']:,} records")
        print(f"   [OK] Words: {len(corpus_data['ranked_words']):,}")
        print(f"   [OK] Characters: {len(corpus_data['ranked_characters']):,}")
    except Exception as e:
        print(f"   [FAIL] {e}")
        return 1

    # Load catalog
    print(f"\n2. Loading catalog from {args.catalog}...")
    print(f"   Canonical: {', '.join(args.canonical_files)}")
    try:
        sense_entries, catalog_chars, word_to_senses = extract_vocabulary_from_catalog(
            args.catalog, args.canonical_files
        )
        print(f"   [OK] Senses: {len(sense_entries)}")
        print(f"   [OK] Words: {len(word_to_senses)}")
        print(f"   [OK] Characters: {len(catalog_chars)}")
    except Exception as e:
        print(f"   [FAIL] {e}")
        return 1

    args.output.mkdir(parents=True, exist_ok=True)

    # Coverage
    print(f"\n3. Coverage analysis...")
    coverage = create_coverage_analysis(sense_entries, catalog_chars, word_to_senses, corpus_data)
    with open(args.output / 'coverage_analysis.json', 'w', encoding='utf-8') as f:
        json.dump(coverage, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Written")

    # Query 1
    print(f"\n4. Query 1: Accessible candidates...")
    q1 = identify_accessible_missing_candidates(word_to_senses, catalog_chars, corpus_data, 20)
    with open(args.output / 'query1_accessible_candidates.json', 'w', encoding='utf-8') as f:
        json.dump(q1, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q1)}")

    # Query 2
    print(f"\n5. Query 2: Frequency candidates...")
    q2 = identify_independent_frequency_candidates(word_to_senses, corpus_data, 20)
    with open(args.output / 'query2_frequency_candidates.json', 'w', encoding='utf-8') as f:
        json.dump(q2, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q2)}")

    # Query 3
    print(f"\n6. Query 3: Character unlock...")
    q3 = calculate_character_unlock_potential(catalog_chars, word_to_senses, corpus_data, 10)
    with open(args.output / 'query3_character_unlock.json', 'w', encoding='utf-8') as f:
        json.dump(q3, f, ensure_ascii=False, indent=2)
    print(f"   [OK] Found {len(q3)}")
    if q3:
        print(f"   [OK] Top: '{q3[0]['character']}' unlocks {q3[0]['words_unlocked']} words")

    # Missing counts
    print(f"\n7. Missing-form counts...")
    missing = calculate_missing_form_counts(word_to_senses, corpus_data)
    with open(args.output / 'missing_form_counts.json', 'w', encoding='utf-8') as f:
        json.dump(missing, f, ensure_ascii=False, indent=2)
    for size, count in sorted(missing.items()):
        print(f"   [OK] Top {size}: {count} missing")

    print(f"\n{'='*60}")
    print("Integration complete")
    print(f"{'='*60}\n")

    return 0


if __name__ == '__main__':
    sys.exit(main())
