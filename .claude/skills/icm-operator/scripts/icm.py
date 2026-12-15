#!/usr/bin/env python3
"""Operate an ICM workspace from its stage contracts. Standard library only.

    python -I icm.py status              each stage: has it run, fresh or stale, its check, what is next
    python -I icm.py load STAGE          the exact files one run of STAGE reads, by layer, with token estimates
    python -I icm.py impact PATH ...     the stages a change to PATH makes stale, in re-run order
    python -I icm.py stamp STAGE         after a run: record what the output was made from (inputs.lock)
    python -I icm.py trace STAGE "TEXT"  the contract and input lines most like a passage of the output
    python -I icm.py edits [STAGE]       gate edits logged in each stage's edits.md; kinds that recur

Every command takes --root DIR and --skip FOLDER. The root defaults to the folder above _tools/ when
this file is copied there; else, inside a git repository, the outermost folder holding AGENTS.md; else
the nearest folder at or above the current one that holds AGENTS.md.

A stage is any CONTEXT.md with an Inputs heading and an Outputs heading. Inputs are the paths in that
section's list items (backticked, or after the item's last colon), relative to the contract, else to
the root; globs are expanded. The item's label, else its sub-heading, says Reference (every run),
Working (this run) or Example. Paths under a Verify heading are read too. Outputs are the backticked
paths in the Outputs section's list items, table rows and sub-headings, never its prose (`a.md` ->
`output/` means output/a.md); with none, the stage's output/. A path inside parentheses is an aside, not
an input or output.
The verdict is check.md beside the outputs: first line `pass` or `fail: <why>`. The contract itself
counts as an input: changing the instructions makes the output stale.
"""
import argparse
import hashlib
import os
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

SKIP = {"node_modules", "_archive", "_templates", "raw", "__pycache__"}
STATUS = {"check.md", "inputs.lock", "edits.md", ".gitkeep"}  # status files, never product
BIG = 256 * 1024          # bytes: above this a file is for a script to read, not for the model
HUGE = 512 * 1024 * 1024  # bytes: above this, fingerprint by size and mtime instead of hashing
HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
SECTION = re.compile(r"^(inputs?|outputs?|verify|verification|checks?|process)\b")
TICK = re.compile(r"`([^`\n]+)`")
ITEM = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+(.*)$")
ARROW = re.compile(r"\s(?:->|→|=>)\s")
NOLOAD = re.compile(r"do\s*n[o']?t\s+load", re.I)
MARK = re.compile(r"<!--\s*(?:from|src|source)\s*:\s*(.+?)\s*-->", re.I)
HAN = "㐀-䶿一-鿿豈-﫿"
HAN_CHAR = re.compile(f"[{HAN}]")
HAN_RUN = re.compile(f"[{HAN}]+")
WORD = re.compile(r"[a-z0-9][a-z0-9'-]{2,}")
STOP = set("""the and for with that this from into are was were has have had not but you your our
their its can will would should could been being than then them they what when where which while who
whom why how all any each more most other some such only own same very also just over under again once
here there about above below after before between both few nor off out too use used""".split())
KIND_ORDER = {"contract": 0, "reference": 1, "example": 2, "working": 3, "verify": 4, "script": 5}
SCRIPT_ONLY = re.compile(r"script[- ]only|read by (?:the )?(?:scripts?|commands?)\b", re.I)


# ---------- reading files ----------

def rel(p, root):
    try:
        return Path(os.path.relpath(p, root)).as_posix()
    except ValueError:  # another drive
        return Path(p).as_posix()


def front_matter(text):
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            return text[3:end], text[end + 4:]
    return "", text


def lines_outside_fences(body):
    fence = None
    for line in body.splitlines():
        s = line.lstrip()
        if s.startswith("```") or s.startswith("~~~"):
            mark = s[:3]
            fence = None if fence == mark else (fence or mark)
            continue
        if fence is None:
            yield line


def looks_like_path(s):
    if " " in s or any(c in s for c in "{}<>|") or re.match(r"^[a-z][a-z0-9+.-]*:", s, re.I):
        return False
    return "/" in s or bool(re.search(r"\.\w{1,5}$", s))


def drop_asides(text):
    """The text without its parenthetical asides, so `x` in "(see `x`)" is not taken for a path.
    Parentheses inside backticks are part of the path and stay."""
    out, depth, tick = [], 0, False
    for ch in text:
        if ch == "`":
            tick = not tick
        elif not tick and ch == "(":
            depth += 1
            continue
        elif not tick and ch == ")" and depth:
            depth -= 1
            continue
        if not depth:
            out.append(ch)
    return "".join(out)


def read_text(p):
    """The text of a file the model could read, or None for a script-only file."""
    try:
        if p.stat().st_size > BIG:
            return None
        data = p.read_bytes()
    except OSError:
        return None
    if b"\0" in data[:8192]:
        return None
    return data.decode("utf-8-sig", errors="replace")


def digest(p):
    try:
        st = p.stat()
        if st.st_size > HUGE:  # fingerprint, not content: "~" then 15 hex of sha256(size, mtime)
            return "~" + hashlib.sha256(f"{st.st_size}:{st.st_mtime_ns}".encode()).hexdigest()[:15]
        h = hashlib.sha256()
        with p.open("rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()[:16]
    except OSError:
        return "missing"


def files_under(paths):
    seen, out = set(), []
    for p in paths:
        if p.is_file():
            found = [p]
        elif p.is_dir():
            found = []
            for d, dirs, names in os.walk(p):
                dirs[:] = sorted(x for x in dirs if not x.startswith(".") and x not in ("node_modules", "__pycache__"))
                found += [Path(d) / n for n in sorted(names) if not n.startswith(".") and n not in STATUS]
        else:
            found = []
        for f in found:
            if f not in seen and f.name not in STATUS:
                seen.add(f)
                out.append(f)
    return out


def tokens(text):
    han = len(HAN_CHAR.findall(text))
    return han + (len(text) - han + 3) // 4


def resolve(token, base, root):
    """Paths a contract token names, and whether they exist: relative to the contract, else the root."""
    token = token.strip().rstrip(",;")
    if any(c in token for c in "*?["):
        parts = Path(token).parts
        i = next(i for i, part in enumerate(parts) if any(c in part for c in "*?["))
        prefix, pattern = Path(*parts[:i]) if i else Path("."), str(Path(*parts[i:]))
        for b in (base, root):
            d = (b / prefix).resolve()
            if d.is_dir():
                hits = sorted(x.resolve() for x in d.glob(pattern) if x.name not in STATUS)
                if hits:
                    return hits, True
        return [(base / token).resolve()], False  # unmatched: stays a pattern, never its whole folder
    for b in (base, root):
        p = (b / token).resolve()
        if p.exists():
            return [p], True
    return [(base / token).resolve()], False


def within(a, b):
    return a == b or b in a.parents


# ---------- contracts ----------

def section_of(title):
    t = re.sub(r"[*_`]", "", title).strip().lower()
    t = re.sub(r"^\d+[.)]?\s*", "", t)
    m = SECTION.match(t)
    if not m:
        return None
    w = m.group(1)
    return {"input": "inputs", "output": "outputs", "verification": "verify", "checks": "check"}.get(w, w)


def kind_of(label, default):
    t = label.lower()
    if SCRIPT_ONLY.search(t):  # hashed for staleness, never loaded into the model's context
        return "script"
    for kind, words in (("reference", ("reference", "every run", "layer 3")),
                        ("example", ("example",)),
                        ("working", ("working", "this run", "layer 4"))):
        if any(w in t for w in words):
            return kind
    return default


class Stage:
    def __init__(self, contract, root):
        self.contract, self.dir, self.root = contract, contract.parent, root
        self.name = rel(self.dir, root)
        self.inputs = []    # [kind, token, paths, found]
        self.optional = set()  # tokens whose item says "optional"
        self.outputs = []   # [token, paths]
        self.optional_out = set()  # output tokens whose item says "optional"
        self.exclude = []   # text of "Do NOT load" lines
        self.check = []     # first lines of the Check section
        self.has = set()
        _, body = front_matter(contract.read_text(encoding="utf-8-sig", errors="replace"))
        sec, level, sub = None, 0, ""
        for line in lines_outside_fences(body):
            h = HEADING.match(line)
            if h:
                lv = len(h.group(1))
                if sec and lv > level:  # a sub-heading stays inside its section
                    sub = h.group(2)
                    if sec == "outputs":
                        self._outputs(h.group(2), item=True)
                    continue
                sec, level, sub = section_of(h.group(2)), lv, ""
                if sec:
                    self.has.add(sec)
                continue
            if sec in ("inputs", "verify"):
                if NOLOAD.search(line):
                    text = re.sub(r"\*\*", "", line).strip().lstrip("-+* ")
                    self.exclude.append(NOLOAD.split(text, 1)[-1].lstrip(" :").strip() or text)
                    continue
                m = ITEM.match(line)
                if m:
                    self._input(m.group(1), sec, sub)
            elif sec == "outputs":
                self._outputs(line)
            elif sec == "check" and line.strip() and len(self.check) < 2:
                self.check.append(re.sub(r"\*\*|^\s*#+\s*|^\s*[-*]\s+", "", line).strip())

    def _input(self, text, sec, sub):
        ticks = [t.strip() for t in TICK.findall(drop_asides(text))]
        if ticks:
            label, toks = text.split("`", 1)[0], [t for t in ticks if looks_like_path(t)]
        else:  # paper style: "- Layer 3 (reference): ../../_config/voice.md"
            label, _, tail = text.rpartition(": ")
            first = tail.split()[0] if tail.split() else ""
            toks = [first] if looks_like_path(first) else []
        kind = "verify" if sec == "verify" else kind_of(label, kind_of(sub, "working"))
        if "optional" in label.lower():
            self.optional.update(toks)
        for tok in toks:
            paths, found = resolve(tok, self.dir, self.root)
            self.inputs.append([kind, tok, paths, found])

    def _outputs(self, line, item=False):
        m = ITEM.match(line)
        if m:
            text = m.group(1)
        elif item or line.lstrip().startswith("|"):
            text = line
        else:  # prose: a path mentioned in a sentence is not a declared output
            return
        optional = "optional" in text.split("`", 1)[0].lower()
        text = drop_asides(text).strip()
        bare = re.match(r"^(\S+)\s+(?:->|→|=>)\s+(\S+)$", text)
        if bare and not TICK.search(text):  # paper style: "- script_draft.md -> output/"
            names, dest = [bare.group(1)], bare.group(2)
        else:
            halves = ARROW.split(text, maxsplit=1)
            names, dest = [t for t in TICK.findall(halves[0]) if looks_like_path(t)], None
            if len(halves) == 2:
                after = [t for t in TICK.findall(halves[1]) if looks_like_path(t)]
                if names and after:
                    dest = after[-1]
                else:
                    names += after
        for n in names:
            tok = f"{dest.rstrip('/')}/{n}" if dest else n
            if Path(tok).name in STATUS:
                continue
            paths, _ = resolve(tok, self.dir, self.root)
            self.outputs.append([tok, paths])
            if optional:
                self.optional_out.add(tok)

    # what the stage reads and writes
    def input_paths(self):
        return [p for _, _, paths, _ in self.inputs for p in paths]

    def output_paths(self):
        return [p for _, paths in self.outputs for p in paths] or [self.dir / "output"]

    def output_files(self):
        return files_under([p for p in self.output_paths() if p.exists()])

    def missing_outputs(self):
        """Declared outputs with no file yet, unless their item says optional."""
        return [rel(paths[0], self.root) for tok, paths in self.outputs if tok not in self.optional_out
                and not files_under([p for p in paths if p.exists()])]

    def input_record(self):
        rec = {rel(self.contract, self.root): digest(self.contract)}
        for _, _, paths, found in self.inputs:
            if not found:
                for p in paths:
                    rec.setdefault(rel(p, self.root), "missing")
                continue
            for f in files_under(paths):
                rec[rel(f, self.root)] = digest(f)
        return rec

    def output_record(self):
        return {rel(f, self.root): digest(f) for f in self.output_files()}

    def lock_path(self):
        out = self.dir / "output"
        return (out if out.is_dir() else self.dir) / "inputs.lock"

    def check_path(self):
        spots = [self.dir / "output", self.dir]
        for p in self.output_paths():
            spots.append(p if p.is_dir() else p.parent)
        for d in spots:
            if (d / "check.md").is_file():
                return d / "check.md"
        return None

    def verdict(self):
        p = self.check_path()
        if not p:
            return "none", ""
        first = next((ln for ln in p.read_text(encoding="utf-8-sig", errors="replace").splitlines() if ln.strip()), "")
        first = re.sub(r"[#*`>]", "", first).strip()
        low = first.lower()
        if low.startswith("pass"):
            return "pass", ""
        if low.startswith("fail"):
            return "fail", first[4:].lstrip(" :-").strip()
        return "?", first


def read_lock(stage):
    p = stage.lock_path()
    if not p.is_file():
        return None
    ins, outs = {}, {}
    for line in p.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        parts = line.split(None, 2)
        if len(parts) == 3:
            (ins if parts[0] == "in" else outs)[parts[2]] = parts[1]
    return ins, outs


def write_lock(stage, ins, outs):
    stamped = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    lines = ["# inputs.lock: what this stage's output was made from. Written by icm.py stamp; do not edit.",
             f"# stamped {stamped}"]
    lines += [f"in   {h:<16}  {p}" for p, h in ins.items()]
    lines += [f"out  {h:<16}  {p}" for p, h in outs.items()]
    path = stage.lock_path()
    path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return path


# ---------- the workspace ----------

def discover(root, skip):
    stages = []
    for d, dirs, names in os.walk(root):
        dirs[:] = sorted(x for x in dirs if not x.startswith(".") and x not in skip)
        if "CONTEXT.md" in names:
            s = Stage(Path(d) / "CONTEXT.md", root)
            if {"inputs", "outputs"} <= s.has:
                stages.append(s)
    return sorted(stages, key=lambda s: s.name)


def graph(stages):
    """Upstream stages of each stage (whose outputs it reads), and all stages in run order."""
    deps = {s: [] for s in stages}
    for s in stages:
        ins = s.input_paths()
        for t in stages:
            if t is not s and any(within(i, o) or within(o, i) for i in ins for o in t.output_paths()):
                deps[s].append(t)
    order, placed = [], set()
    while len(order) < len(stages):
        ready = [s for s in stages if s not in placed and all(d in placed for d in deps[s])]
        if not ready:  # a cycle: take the rest by name
            ready = [s for s in stages if s not in placed][:1]
        order.append(ready[0])
        placed.add(ready[0])
    return order, deps


def default_root():
    here = Path(__file__).resolve().parent
    if here.name == "_tools":
        return here.parent
    cwd = Path.cwd().resolve()
    found = []
    for c in (cwd, *cwd.parents):
        if (c / "AGENTS.md").is_file():
            found.append(c)
        if (c / ".git").exists():  # inside a repository: its outermost AGENTS.md is the root
            return found[-1] if found else c
    return found[0] if found else cwd


def find_stage(stages, arg, root):
    for b in (Path.cwd(), root):
        c = (b / arg).resolve()
        if c.is_file():
            c = c.parent
        for s in stages:
            if s.dir == c:
                return s
    hits = [s for s in stages if s.dir.name == arg] or [s for s in stages if arg in s.name]
    if len(hits) == 1:
        return hits[0]
    names = ", ".join(s.name for s in (hits or stages)) or "none found"
    sys.exit(f"no single stage matches {arg!r}. Stages: {names}")


def table(rows, head):
    rows = [head] + rows
    width = [max(len(str(r[i])) for r in rows) for i in range(len(head) - 1)]
    for r in rows:
        print("  ".join(str(c).ljust(width[i]) for i, c in enumerate(r[:-1])) + "  " + str(r[-1]))


def brief(items, n=3):
    items = list(items)
    return ", ".join(items[:n]) + (f" and {len(items) - n} more" if len(items) > n else "")


# ---------- status ----------

def assess(s):
    outs = s.output_files()
    check, why = s.verdict()
    notes = []
    a = {"outs": outs, "check": check, "why": why, "changed": [], "edited": []}
    a["missing_ref"] = [rel(paths[0], s.root) for k, tok, paths, found in s.inputs
                        if k == "reference" and not found and tok not in s.optional]
    a["missing_in"] = [rel(paths[0], s.root) for k, tok, paths, found in s.inputs
                       if k in ("working", "verify", "example", "script") and not found and tok not in s.optional]
    a["missing_out"] = s.missing_outputs()
    lock = read_lock(s)
    if not outs:
        a["run"] = "not run"
        if check != "none":
            notes.append(f"check.md ({check}) has no output beside it")
            a["check"] = "-"
    elif a["missing_out"]:  # a committed file alone is not a run: the run makes all of them
        a["run"] = "partial"
        notes.append("missing output: " + brief(a["missing_out"]))
    elif lock:
        cur = s.input_record()
        ins, recorded = lock
        a["changed"] = [p for p, h in ins.items() if cur.get(p, "missing") != h] + [p for p in cur if p not in ins]
        a["run"] = "stale" if a["changed"] else "fresh"
        now = s.output_record()
        a["edited"] = [p for p, h in recorded.items() if now.get(p, "missing") != h] + [p for p in now if p not in recorded]
    else:
        ins = [s.contract] + files_under([p for p in s.input_paths() if p.exists()])
        newest = max((f.stat().st_mtime for f in ins), default=0)
        oldest = min(f.stat().st_mtime for f in outs)
        a["run"] = "stale?" if newest > oldest + 2 else "unstamped"
    if a["changed"]:
        notes.append("changed: " + brief(a["changed"]))
    if a["edited"]:
        notes.append(f"edited at gate ({len(a['edited'])} file{'s' * (len(a['edited']) != 1)}): log in edits.md, then stamp --accept-edits")
    if a["missing_ref"]:
        notes.append("missing reference: " + brief(a["missing_ref"]))
    a["notes"] = notes
    return a


def done(a):
    return a["run"] in ("fresh", "unstamped") and a["check"] == "pass"


def next_action(s, a):
    if a["missing_ref"]:
        return f"unblock {s.name}: missing reference {brief(a['missing_ref'])}"
    if a["run"] in ("not run", "partial"):
        if a["missing_in"]:
            return f"unblock {s.name}: missing input {brief(a['missing_in'])}"
        return f"run {s.name}" + (f": missing output {brief(a['missing_out'])}" if a["run"] == "partial" else "")
    if a["run"] == "stale":
        return f"re-run {s.name}: changed {brief(a['changed'])}"
    if a["run"] == "stale?":
        return f"re-run {s.name}: an input is newer than its output (stamp after the run to know exactly)"
    if a["check"] == "fail":
        return f"fix and re-run {s.name}: {a['why'] or 'check.md says fail'}"
    if a["check"] == "?":
        return f"check {s.name}: first line of check.md is neither pass nor fail ({a['why'][:60]})"
    return f"check {s.name}: {s.check[0][:100] if s.check else 'its Check section'}"


def cmd_status(root, stages, args):
    order, deps = graph(stages)
    info = {s: assess(s) for s in order}
    rows, nexts = [], []
    for s in order:
        a = info[s]
        up = [d.name for d in deps[s] if not done(info[d])]
        notes = list(a["notes"])
        if up:
            notes.append(("upstream not done, this output may change: " if a["outs"] else "waiting on: ") + brief(up))
        elif a["missing_in"] and a["run"] in ("not run", "partial"):
            notes.append("missing input: " + brief(a["missing_in"]))
        if not done(a) and not up:
            nexts.append(next_action(s, a))
        rows.append((s.name, a["run"], a["check"], "; ".join(notes)))
    if not stages:
        print(f"No stages under {root}: a stage is a CONTEXT.md with Inputs and Outputs headings.")
        return 0
    print(f"Workspace {root}\n")
    table(rows, ("STAGE", "RUN", "CHECK", "NOTES"))
    print()
    for n in nexts or ["nothing: every stage is current and passed its check"]:
        print("next:", n)
    return 0


# ---------- load ----------

def cmd_load(root, stages, args):
    s = find_stage(stages, args.stage, root)
    makers = {}
    for t in stages:
        for o in t.output_paths():
            makers[o] = t
    rows, totals, missing_ref, script_only = [], defaultdict(int), [], 0

    def add(layer, p, token=None, found=True):
        nonlocal script_only
        shown = rel(p, root) + ("/" if p.is_dir() else "")
        if not found:
            maker = next((t for o, t in makers.items() if t is not s and (within(p, o) or within(o, p))), None)
            note = ("optional, absent" if token in s.optional else
                    f"not made yet: output of {maker.name}" if maker else "MISSING")
            rows.append((layer, shown, note))
            return
        files = files_under([p])
        if layer.startswith("--"):
            rows.append((layer, shown, f"not loaded: the commands read it ({len(files)} file{'s' * (len(files) != 1)})"))
            return
        n, big = 0, 0
        for f in files:
            text = read_text(f)
            if text is None:
                big += 1
            else:
                n += tokens(text)
        script_only += big
        totals[layer[:2]] += n
        size = f"{n:,}" if not big else (f"{n:,} + {big} script-only" if n else "script-only")
        if p.is_dir():
            size += f" ({len(files)} files)"
        rows.append((layer, shown, size))

    entry = root / "AGENTS.md"
    if entry.is_file() and entry != s.contract:
        add("L0 entry", entry)
    chain, d = [], s.dir.parent
    while d != root and root in d.parents:
        chain.append(d)
        d = d.parent
    for p in [root / "CONTEXT.md"] + [c / n for c in reversed(chain) for n in ("AGENTS.md", "CONTEXT.md")]:
        if p.is_file() and p != s.contract:
            add("L1 routing", p)
    add("L2 contract", s.contract)
    layer_of = {"reference": "L3 reference", "example": "L3 example", "working": "L4 working", "verify": "L4 verify",
                "script": "-- script-only"}
    for kind in layer_of:
        for k, tok, paths, found in s.inputs:
            if k != kind:
                continue
            if not found:
                add(layer_of[kind], paths[0], tok, False)
                if kind == "reference" and tok not in s.optional:
                    missing_ref.append(tok)
                continue
            if kind == "script" and len(paths) > 1:  # one row per glob: the commands read it, the model does not
                shown = rel(Path(os.path.normpath(s.dir / tok)), root)
                n = len(files_under(paths))
                rows.append((layer_of[kind], shown, f"not loaded: the commands read it ({n} files)"))
                continue
            for p in paths:
                add(layer_of[kind], p)

    total = sum(totals.values())
    print(f"Load for {s.name}. Read these in order and nothing else (tokens are estimates).\n")
    table(rows, ("LAYER", "PATH", "TOKENS"))
    print(f"\ntotal ~{total:,} of a {args.budget:,} budget  "
          f"[L0-L2 {totals['L0'] + totals['L1'] + totals['L2']:,} | L3 {totals['L3']:,} | L4 {totals['L4']:,}]")
    if script_only:
        print(f"script-only: {script_only} file(s) over {BIG // 1024} KB or binary. The contract's commands read them; the model does not.")
    for e in s.exclude:
        print("do not load:", e)
    problems = []
    if missing_ref:
        problems.append(f"missing reference: {brief(missing_ref)}. The stage cannot run until it exists.")
    if total > args.budget:
        problems.append("over budget: tighten Inputs, push detail into a reference the contract points at, or split the stage.")
    for p in problems:
        print("STOP:", p)
    return 1 if problems else 0


# ---------- impact ----------

def cmd_impact(root, stages, args):
    order, deps = graph(stages)
    targets = []
    for t in args.paths:
        c = next(((b / t).resolve() for b in (Path.cwd(), root) if (b / t).exists()), (root / t).resolve())
        targets.append(c)
    why = defaultdict(list)
    for s in stages:
        if any(within(s.contract, t) for t in targets):
            why[s].append("its contract")
        for k, tok, paths, _ in s.inputs:
            if any(within(p, t) or within(t, p) for p in paths for t in targets):
                why[s].append(f"{k} input `{tok}`")
    made_by = [s for s in stages if any(within(t, o) for t in targets for o in s.output_paths())]
    hit, frontier = set(why), list(why)
    while frontier:
        x = frontier.pop()
        for s in stages:
            if x in deps[s] and s not in hit:
                hit.add(s)
                frontier.append(s)
                why[s].append(f"reads the output of {x.name}")
    for s in made_by:
        print(f"note: {brief(rel(t, root) for t in targets if any(within(t, o) for o in s.output_paths()))} "
              f"is output of {s.name}. A hand edit there is a gate edit; to change every run, change {s.name}'s sources.")
    if not hit:
        print("No stage reads " + brief(rel(t, root) for t in targets) + ". Nothing goes stale.")
        return 0
    print("Re-run in this order, each through its check:\n")
    table([(i + 1, s.name, "; ".join(dict.fromkeys(why[s]))) for i, s in enumerate(x for x in order if x in hit)],
          ("#", "STAGE", "BECAUSE"))
    return 0


# ---------- stamp ----------

def cmd_stamp(root, stages, args):
    s = find_stage(stages, args.stage, root)
    outs = s.output_record()
    if not outs:
        sys.exit(f"{s.name} has no output yet: run it, then stamp.")
    old = read_lock(s)
    if args.accept_edits:
        if not old:
            sys.exit(f"{s.name} has no inputs.lock to keep: stamp it without --accept-edits.")
        path = write_lock(s, old[0], outs)
        print(f"Accepted the outputs as they are now as {s.name}'s baseline; inputs record kept. {rel(path, root)}")
        return 0
    ins = s.input_record()
    path = write_lock(s, ins, outs)
    missing = [p for p, h in ins.items() if h == "missing"]
    print(f"Stamped {s.name}: {len(ins)} inputs (contract included), {len(outs)} outputs -> {rel(path, root)}")
    if missing:
        print("recorded as missing: " + brief(missing))
    if s.missing_outputs():
        print("not made yet: " + brief(s.missing_outputs()) + ". Status says partial until the run makes it.")
    chk = s.check_path()
    if chk and not args.keep_check:
        verdict = s.verdict()[0]
        chk.unlink()
        print(f"Removed the previous check.md ({verdict}): a verdict belongs to one output, and this one needs its own check.")
    return 0


# ---------- trace ----------

def stem(w):
    for suf in ("ing", "edly", "ed", "es", "ly", "s"):
        if len(w) > len(suf) + 3 and w.endswith(suf):
            w = w[:-len(suf)]
            break
    return w[:7]


def features(text):
    words = {stem(w.strip("'-")) for w in WORD.findall(text.lower())} - STOP
    grams = set()
    for run in HAN_RUN.findall(text):
        grams.update([run] if len(run) == 1 else (run[i:i + 2] for i in range(len(run) - 1)))
    return words | grams


def cmd_trace(root, stages, args):
    s = find_stage(stages, args.stage, root)
    q = features(args.text)
    if not q:
        sys.exit("TEXT has no words to match: quote a longer passage.")

    def score(line):
        f = features(line)
        return len(q & f) / len(q) if f else 0.0

    best = None
    for f in s.output_files():
        text = read_text(f)
        if text is None:
            continue
        lines = text.splitlines()
        for i, line in enumerate(lines):
            sc = score(line)
            if sc and (best is None or sc > best[0]):
                best = (sc, f, i, lines)
    print(f"Trace in {s.name}: {len(q)} features from the passage.\n")
    if best:
        sc, f, i, lines = best
        print(f"in output: {rel(f, root)}:{i + 1}  ({sc:.0%} match)")
        mark = next((MARK.search(lines[j]).group(1) for j in range(i, -1, -1) if MARK.search(lines[j])), None)
        print(f"provenance marker above it: {mark}" if mark else "no provenance marker above it (see contract-sections.md to add them)")
        print()
    sources = [("contract", s.contract)]
    for k, _, paths, found in sorted(s.inputs, key=lambda x: KIND_ORDER.get(x[0], 9)):
        if found:
            sources += [(k, f) for f in files_under(paths)]
    hits, per_file = [], defaultdict(float)
    for kind, f in dict.fromkeys(sources):
        text = read_text(f)
        if text is None:
            continue
        for i, line in enumerate(text.splitlines()):
            sc = score(line)
            if sc >= 0.2 or (sc and len(q & features(line)) >= 2):
                hits.append((sc, KIND_ORDER.get(kind, 9), kind, rel(f, root), i + 1, line.strip()))
                per_file[(kind, rel(f, root))] += sc
    if not hits:
        print("No line in the contract or inputs shares enough with the passage. Likely causes: a missing rule, "
              "or a misread. See references/debugging.md.")
        return 0
    hits.sort(key=lambda h: (-h[0], h[1]))
    table([(f"{h[0]:.0%}", h[2], f"{h[3]}:{h[4]}", " ".join(h[5].split())[:110]) for h in hits[:args.top]],
          ("MATCH", "KIND", "WHERE", "LINE"))
    print("\nfiles by total match:")
    for (kind, path), total in sorted(per_file.items(), key=lambda x: -x[1])[:5]:
        print(f"  {total:5.2f}  {kind:<9}  {path}")
    print("\nThe ranking is word overlap only. Read the top lines in place, then name the cause (references/debugging.md).")
    return 0


# ---------- edits ----------

def cmd_edits(root, stages, args):
    order, _ = graph(stages)
    if args.stage:
        order = [find_stage(stages, args.stage, root)]
    rows, recurring, quiet, found = [], [], [], False
    for s in order:
        f = s.dir / "edits.md"
        if not f.is_file():
            continue
        found = True
        runs, edited, kinds = set(), set(), defaultdict(set)
        _, body = front_matter(f.read_text(encoding="utf-8-sig", errors="replace"))
        n = 0
        for line in lines_outside_fences(body):
            m = ITEM.match(line)
            if not m or "|" not in m.group(1):
                continue
            parts = [p.strip() for p in m.group(1).split("|")]
            if len(parts) < 3:
                continue
            n += 1
            run, kind = parts[1] or f"line-{n}", parts[2].lower()
            if run.lower() == "amended":  # the source was fixed: count this kind afresh
                kinds.pop(kind, None)
                continue
            runs.add(run)
            if kind and kind != "none":
                edited.add(run)
                kinds[kind].add(run)
        rate = f"{len(edited) / len(runs):.0%}" if runs else "-"
        rows.append((s.name, len(runs), len(edited), rate))
        recurring += [(s.name, k, len(r)) for k, r in sorted(kinds.items()) if len(r) >= args.threshold]
        if len(runs) >= args.threshold and not edited:
            quiet.append(s.name)
    if not found:
        print("No edits.md in any stage. Log one line per run at each gate: - date | run | kind | note")
        return 0
    print("Gate edits, per stage (runs logged, runs with an edit, rate):\n")
    table([(r[0], r[1], r[2], r[3]) for r in rows], ("STAGE", "RUNS", "EDITED", "RATE"))
    if recurring:
        print(f"\nRecurring (at least {args.threshold} runs since the last amendment): fix the source, then log `amended`.")
        for name, kind, count in recurring:
            print(f"  {name}  {kind} x{count}  -> amend {name}/CONTEXT.md or the reference that governs {kind}")
    if quiet:
        print(f"\nNever edited in {args.threshold}+ logged runs: {brief(quiet)}. Candidates to fold or to check by script, "
              "unless the person or the contract requires that gate.")
    return 0


# ---------- main ----------

def main():
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--root", type=Path, help="workspace root (default: found from here)")
    common.add_argument("--skip", action="append", default=[], help="folder name to skip when finding stages")
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    # The same options before the subcommand too: agents write both orders.
    ap.add_argument("--root", dest="root_before", type=Path, metavar="ROOT", help="workspace root (default: found from here)")
    ap.add_argument("--skip", dest="skip_before", action="append", default=[], metavar="SKIP",
                    help="folder name to skip when finding stages")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status", parents=[common], help="each stage's state and what is next")
    p = sub.add_parser("load", parents=[common], help="the files one run of a stage reads")
    p.add_argument("stage")
    p.add_argument("--budget", type=int, default=8000)
    p = sub.add_parser("impact", parents=[common], help="the stages a change to these paths makes stale")
    p.add_argument("paths", nargs="+")
    p = sub.add_parser("stamp", parents=[common], help="record what a stage's output was made from")
    p.add_argument("stage")
    p.add_argument("--accept-edits", action="store_true", help="re-record only the outputs, after a gate edit")
    p.add_argument("--keep-check", action="store_true", help="keep the existing check.md (adopting a checked output)")
    p = sub.add_parser("trace", parents=[common], help="the contract and input lines most like a passage")
    p.add_argument("stage")
    p.add_argument("text")
    p.add_argument("--top", type=int, default=10)
    p = sub.add_parser("edits", parents=[common], help="gate edit rates and recurring kinds")
    p.add_argument("stage", nargs="?")
    p.add_argument("--threshold", type=int, default=3)
    args = ap.parse_args()
    root = (args.root or args.root_before or default_root()).resolve()
    stages = discover(root, SKIP | set(args.skip) | set(args.skip_before))
    fn = {"status": cmd_status, "load": cmd_load, "impact": cmd_impact,
          "stamp": cmd_stamp, "trace": cmd_trace, "edits": cmd_edits}[args.cmd]
    sys.exit(fn(root, stages, args))


if __name__ == "__main__":
    main()
