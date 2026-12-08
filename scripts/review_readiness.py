"""Report release readiness from reviewer-authored evidence; never approve or synthesize content."""
import csv,json,pathlib,re,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
def rows(name):
 with (ROOT/'content'/name).open(encoding='utf8',newline='') as f:return list(csv.DictReader(f,delimiter='\t'))
def report():
 starter=rows('starter_review.tsv');audio=rows('audio_benchmark.tsv')
 def starter_ok(x):
  return (x['review_status']=='approved' and bool(x['reviewer'].strip()) and bool(x['reviewed_at'].strip()) and all(x[k].strip() for k in ['hanzi','pinyin_draft','sense_gloss_draft','example_draft','example_translation_draft']) and x['isolated_eligibility'] in ['yes','no'] and x['pair_eligibility'] in ['yes','no'] and (x['pair_eligibility']!='yes' or x['isolated_eligibility']=='yes'))
 def audio_ok(x):
  return x['status']=='approved' and x['verdict']=='pass' and all(x[k].strip() for k in ['voice','model','license_evidence','native_reviewer']) and bool(re.fullmatch('[a-fA-F0-9]{64}',x['recording_sha256']))
 ids=[x['candidate_id'] for x in starter];aids=[x['sample_id'] for x in audio]
 if len(ids)!=80 or len(set(ids))!=80 or len(aids)!=50 or len(set(aids))!=50:raise ValueError('Unexpected review bank inventory')
 return {'starter':{'total':len(starter),'review_metadata_ready':sum(map(starter_ok,starter)),'pending':[x['candidate_id'] for x in starter if not starter_ok(x)]},'audio_benchmark':{'total':len(audio),'review_metadata_ready':sum(map(audio_ok,audio)),'pending':[x['sample_id'] for x in audio if not audio_ok(x)]},'note':'Metadata preflight only: does not verify linguistic quality, audio bytes/license, complete exercise bank or authorize release.'}
if __name__=='__main__':
 r=report();print(json.dumps(r,ensure_ascii=False,indent=2));sys.exit(1 if '--require-ready' in sys.argv and (r['starter']['pending'] or r['audio_benchmark']['pending']) else 0)
