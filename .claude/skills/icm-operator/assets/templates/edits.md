# {NN_stage-name} - check edits

What a person changed in this stage's output before it passed its check, one line per run. `icm.py edits` counts the kinds; a kind that keeps coming back is a rule to write into the contract or a reference.

Line: `- date | run | kind | note`. Log `none` when the output passed untouched. Several kinds in one run are several lines with the same run id. After a recurring kind is fixed at the source, log `- date | amended | kind | what changed and where`; counting for that kind starts over.

Kinds: direction, structure, length, tone, fact, alignment, format, none. Add one here before using it.

## Log

