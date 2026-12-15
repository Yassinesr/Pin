# Delegation brief - {stage}

You are running one stage of an ICM workspace. Its contract is the whole job.

Workspace root: `{root}`
Contract: `{stage}/CONTEXT.md`. Read it first.

Then read these, in this order, and nothing else:
{the L3 and L4 paths from `icm.py load {stage}`, one per line}

Write only: {the declared output paths}

Rules:
- Follow the contract's Process in order. A step that names a command is that command, run from the workspace root.
- If an input is missing, empty, or contradicts the contract, stop and report it. Do not fill the gap.
- Do not edit any input or reference. Do not write check.md. Do not start another stage.
- At a step marked [pause], stop and return what you have so far.

Return: the paths you wrote, and anything in the inputs that looked wrong, missing or contradictory.
