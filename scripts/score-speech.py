"""Aggregate deidentified two-rater speech results from JSON Lines. No audio or text required."""
import json,sys,statistics,math
from collections import defaultdict
groups=defaultdict(list)
for line in sys.stdin:
 row=json.loads(line)
 if set(row)!={'provider','task','group','rater_a','rater_b','decision','ms'}:raise ValueError('Unexpected fields')
 if row['task'] not in ('pronunciation','reply','context','recording'):raise ValueError('Unknown task')
 if type(row['rater_a'])!=bool or type(row['rater_b'])!=bool or (row['decision'] is not None and type(row['decision'])!=bool):raise ValueError('Invalid label')
 if not math.isfinite(row['ms']) or row['ms']<0:raise ValueError('Invalid latency')
 groups[(row['provider'],row['task'],row['group'])].append(row)
def rate(n,d):return round(n/d,4) if d else None
for (provider,task,group),rows in sorted(groups.items()):
 agreed=[r for r in rows if r['rater_a']==r['rater_b']]
 graded=[r for r in agreed if r['decision'] is not None]
 valid=[r for r in agreed if r['rater_a']]
 invalid=[r for r in agreed if not r['rater_a']]
 print(json.dumps(dict(provider=provider,task=task,group=group,n=len(rows),rater_disagreements=len(rows)-len(agreed),
  coverage=rate(len(graded),len(agreed)),agreement=rate(sum(r['decision']==r['rater_a'] for r in graded),len(graded)),
  false_penalties=rate(sum(r['decision'] is False for r in valid),len(valid)),
  valid_accepted=rate(sum(r['decision'] is True for r in valid),len(valid)),
  invalid_accepted=rate(sum(r['decision'] is True for r in invalid),len(invalid)),median_ms=statistics.median(r['ms'] for r in rows))))
