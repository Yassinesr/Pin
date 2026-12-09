#!/usr/bin/env python3
"""
Analyze content catalog and create corpus integration files.
Bridges corpus intelligence with content production pipeline.
"""

import json
import sys
from pathlib import Path
from collections import defaultdict, Counter
from typing import Dict, List, Set, Tuple

def extract_vocabulary_from_content(content_dir: Path) -> Tuple[List[Dict], Set[str]]:
    """Extract all vocabulary items and characters from content files."""
    vocab_items = []
    all_characters = set()

    content_files = [
        'practical_v2_runtime_source.json',
        'starter_bank_source.json',
        'context_frames_runtime.json',
        'grammar_additions.json',
        'shopping_prices_complete.json',
        'transportation_routes_draft.json'
    ]

    for filename in content_files:
        filepath = content_dir / filename
        if not filepath.exists():
            continue

        try:
            with open(filepath, encoding='utf-8') as f:
                data = json.load(f)

            # Handle different JSON structures
            items = []
            if isinstance(data, dict):
                if 'senses' in data:
                    items = data['senses']
                elif 'entries' in data:
                    items = data['entries']

            for item in items:
                hanzi = item.get('hanzi', '')
                if hanzi:
                    vocab_items.append({
                        'word': hanzi,
                        'pinyin': item.get('pinyin', ''),
                        'gloss': item.get('gloss', ''),
                        'source_file': filename,
                        'id': item.get('id', '')
                    })

                    # Extract Han characters
                    for char in hanzi:
                        if '一' <= char <= '鿿':
                            all_characters.add(char)

        except Exception as e:
            print(f"Warning: Could not process {filename}: {e}", file=sys.stderr)

    return vocab_items, all_characters

def analyze_character_usage(vocab_items: List[Dict]) -> Dict:
    """Analyze which characters are used and how often."""
    char_usage = defaultdict(lambda: {'count': 0, 'in_words': []})

    for item in vocab_items:
        word = item['word']
        for char in word:
            if '一' <= char <= '鿿':
                char_usage[char]['count'] += 1
                char_usage[char]['in_words'].append(word)

    return dict(char_usage)

def create_coverage_analysis(vocab_items: List[Dict], all_characters: Set[str],
                            corpus_data: Dict) -> Dict:
    """
    Compare current catalog with corpus statistics.
    Uses fixture data for now; will use real corpus when available.
    """

    # Extract current catalog stats
    catalog_words = set(item['word'] for item in vocab_items)
    catalog_chars = all_characters

    # Corpus stats (from fixture or real corpus)
    corpus_words = set(corpus_data.get('words', []))
    corpus_chars = set(corpus_data.get('characters', []))

    # Calculate coverage
    words_covered = catalog_words.intersection(corpus_words)
    chars_covered = catalog_chars.intersection(corpus_chars)

    return {
        'catalog_summary': {
            'total_vocabulary_entries': len(vocab_items),
            'unique_word_forms': len(catalog_words),
            'unique_characters': len(catalog_chars)
        },
        'corpus_summary': {
            'corpus_status': corpus_data.get('status', 'fixture'),
            'total_corpus_words': len(corpus_words),
            'total_corpus_characters': len(corpus_chars)
        },
        'coverage': {
            'words_in_both': len(words_covered),
            'words_in_catalog_only': len(catalog_words - corpus_words),
            'words_in_corpus_only': len(corpus_words - catalog_words),
            'characters_in_both': len(chars_covered),
            'characters_in_catalog_only': len(catalog_chars - corpus_chars),
            'characters_in_corpus_only': len(corpus_chars - catalog_chars)
        },
        'overlap_details': {
            'covered_words': sorted(list(words_covered)),
            'catalog_only_words': sorted(list(catalog_words - corpus_words)),
            'corpus_only_words': sorted(list(corpus_words - corpus_chars))[:100]  # Limit to first 100
        }
    }

def identify_priority_gaps(vocab_items: List[Dict], corpus_data: Dict) -> List[Dict]:
    """
    Identify high-value missing content based on corpus frequency.
    Returns priority candidates for content authoring.
    """

    catalog_words = set(item['word'] for item in vocab_items)
    gaps = []

    # From corpus ranked words, find what's missing
    for word_data in corpus_data.get('ranked_words', []):
        word = word_data['word']
        if word not in catalog_words:
            gaps.append({
                'word': word,
                'corpus_rank': word_data.get('rank'),
                'frequency': word_data.get('count'),
                'required_character_rank': word_data.get('requiredCharacterRank'),
                'priority_score': calculate_priority_score(word_data)
            })

    # Sort by priority score
    gaps.sort(key=lambda x: x['priority_score'], reverse=True)

    return gaps[:50]  # Top 50 priority gaps

def calculate_priority_score(word_data: Dict) -> float:
    """
    Calculate priority score for a gap word.
    Higher score = higher priority for content authoring.
    """
    frequency = word_data.get('count', 0)
    char_rank = word_data.get('requiredCharacterRank', 999999)

    # Simple heuristic: high frequency + low character rank = high priority
    # Real implementation would be more sophisticated
    return frequency * 100 / (char_rank + 1)

def create_lookup_index(vocab_items: List[Dict], corpus_data: Dict) -> Dict:
    """
    Create efficient lookup index for content authors.
    Maps words to their corpus statistics.
    """
    index = {}

    # Index corpus data by word
    corpus_index = {w['word']: w for w in corpus_data.get('ranked_words', [])}

    # Add catalog information
    for item in vocab_items:
        word = item['word']
        index[word] = {
            'in_catalog': True,
            'pinyin': item['pinyin'],
            'gloss': item['gloss'],
            'source_file': item['source_file'],
            'corpus_data': corpus_index.get(word, {'in_corpus': False})
        }

    # Add corpus-only words
    catalog_words = set(item['word'] for item in vocab_items)
    for word_data in corpus_data.get('ranked_words', []):
        word = word_data['word']
        if word not in catalog_words:
            index[word] = {
                'in_catalog': False,
                'corpus_data': word_data
            }

    return index

def load_corpus_data(corpus_output_dir: Path) -> Dict:
    """Load corpus intelligence outputs."""

    # Try to load from actual corpus outputs
    words_file = corpus_output_dir / 'words_ranked.csv'
    chars_file = corpus_output_dir / 'characters_ranked.csv'

    corpus_status = 'fixture'  # Default assumption
    words = []
    characters = []
    ranked_words = []

    if words_file.exists() and chars_file.exists():
        # Parse CSV files
        import csv

        with open(chars_file, encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                characters.append(row['form'])

        with open(words_file, encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                word = row['form']
                words.append(word)
                ranked_words.append({
                    'word': word,
                    'rank': int(row['rank']),
                    'count': int(row['count']),
                    'requiredCharacterRank': int(row.get('requiredCharacterRank', 999999))
                })

    return {
        'status': corpus_status,
        'words': words,
        'characters': characters,
        'ranked_words': ranked_words
    }

def analyze_character_unlock_potential(all_characters: Set[str], corpus_data: Dict) -> List[Dict]:
    """
    Identify characters with high unlock potential.
    Characters that enable learning many new words.
    """

    catalog_chars = all_characters
    unlock_analysis = []

    # For each character not in catalog, count how many corpus words it would unlock
    corpus_chars = set(corpus_data.get('characters', []))
    missing_chars = corpus_chars - catalog_chars

    for char in missing_chars:
        # Count words in corpus that use this character
        words_using_char = [w for w in corpus_data.get('ranked_words', [])
                           if char in w['word']]

        if words_using_char:
            unlock_analysis.append({
                'character': char,
                'words_enabled': len(words_using_char),
                'example_words': [w['word'] for w in words_using_char[:5]],
                'avg_word_frequency': sum(w['count'] for w in words_using_char) / len(words_using_char)
            })

    # Sort by potential impact
    unlock_analysis.sort(key=lambda x: x['words_enabled'] * x['avg_word_frequency'], reverse=True)

    return unlock_analysis[:30]  # Top 30

def main():
    """Generate all integration files."""

    base_dir = Path(__file__).parent.parent
    content_dir = base_dir / 'content'
    corpus_output_dir = base_dir / '.worktrees' / 'corpus-intelligence' / 'pipelines' / '01_corpus' / 'output'
    output_dir = Path(__file__).parent

    print("Analyzing content catalog...")
    vocab_items, all_characters = extract_vocabulary_from_content(content_dir)

    print(f"Found {len(vocab_items)} vocabulary entries")
    print(f"Found {len(all_characters)} unique characters")

    print("\nLoading corpus data...")
    corpus_data = load_corpus_data(corpus_output_dir)
    print(f"Corpus status: {corpus_data['status']}")

    print("\nGenerating coverage analysis...")
    coverage = create_coverage_analysis(vocab_items, all_characters, corpus_data)
    with open(output_dir / 'coverage_analysis.json', 'w', encoding='utf-8') as f:
        json.dump(coverage, f, ensure_ascii=False, indent=2)

    print("\nIdentifying priority gaps...")
    gaps = identify_priority_gaps(vocab_items, corpus_data)
    with open(output_dir / 'priority_gaps.json', 'w', encoding='utf-8') as f:
        json.dump(gaps, f, ensure_ascii=False, indent=2)

    print("\nAnalyzing character unlock potential...")
    unlock = analyze_character_unlock_potential(all_characters, corpus_data)
    with open(output_dir / 'character_unlock_analysis.json', 'w', encoding='utf-8') as f:
        json.dump(unlock, f, ensure_ascii=False, indent=2)

    print("\nCreating corpus lookup index...")
    lookup = create_lookup_index(vocab_items, corpus_data)
    with open(output_dir / 'corpus_lookup_index.json', 'w', encoding='utf-8') as f:
        json.dump(lookup, f, ensure_ascii=False, indent=2)

    print(f"\nIntegration files written to {output_dir}")
    print(f"  - coverage_analysis.json")
    print(f"  - priority_gaps.json ({len(gaps)} gaps identified)")
    print(f"  - character_unlock_analysis.json ({len(unlock)} characters)")
    print(f"  - corpus_lookup_index.json ({len(lookup)} entries)")

    return 0

if __name__ == '__main__':
    sys.exit(main())
