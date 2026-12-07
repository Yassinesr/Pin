#!/usr/bin/env python3
"""Preflight guard for Hill Climb execution.

Validates that execution is from a linked worktree (not primary checkout).
Invokes the pinned upstream climb.py with arguments forwarded unchanged.
Preserves stdout, stderr and exit status.

Never creates, deletes, resets or cleans worktrees.
Never deletes files or directories.
Never modifies Git branches.
"""

import os
import subprocess
import sys
from pathlib import Path


def is_primary_checkout():
    """Check if we're in the primary checkout (not a linked worktree)."""
    # Get repository root
    result = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"],
        capture_output=True,
        text=True,
        check=True
    )
    repo_root = Path(result.stdout.strip())

    # Get the current worktree path
    result = subprocess.run(
        ["git", "rev-parse", "--show-prefix"],
        capture_output=True,
        text=True,
        check=True
    )
    prefix = result.stdout.strip()

    # In primary checkout, the worktree root == repo root and prefix is empty
    # In a linked worktree, prefix contains the worktree path component
    return prefix == ""


def get_worktree_info():
    """Get information about the current worktree from Git metadata."""
    try:
        result = subprocess.run(
            ["git", "worktree", "list", "--porcelain"],
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            return None

        # Parse worktree list output
        worktrees = []
        current = {}
        for line in result.stdout.strip().split('\n'):
            if line.startswith('worktree '):
                if current:
                    worktrees.append(current)
                current = {'path': line[len('worktree '):].strip()}
            elif line.startswith('HEAD '):
                current['head'] = line[len('HEAD '):].strip()
            elif line.startswith('branch '):
                current['branch'] = line[len('branch '):].strip()
        if current:
            worktrees.append(current)

        return worktrees
    except Exception:
        return None


def main():
    # Get script directory (where this guard is located)
    script_dir = Path(__file__).resolve().parent
    # climb.py is in the same directory as this guard
    climb_script = script_dir / "climb.py"

    if not climb_script.exists():
        print(f"Error: climb.py not found at {climb_script}", file=sys.stderr)
        sys.exit(1)

    # Validate we're not in the primary checkout
    if is_primary_checkout():
        print("Error: Hill Climb must run from a linked worktree, not the primary checkout.", file=sys.stderr)
        print("Create a worktree first:", file=sys.stderr)
        print("  git worktree add --detach ../pin-climb-worktree", file=sys.stderr)
        print("  cd ../pin-climb-worktree", file=sys.stderr)
        print("  python3 .claude/skills/hill-climb/scripts/preflight_guard.py init ...", file=sys.stderr)
        sys.exit(1)

    # Verify we're in a linked worktree by checking for .git reference
    git_dir = Path(".git")
    if not git_dir.is_dir() or not (git_dir / "commondir").exists():
        # Check if .git is a file pointing to a worktree
        if not git_dir.is_file():
            print("Error: Not in a Git repository or worktree.", file=sys.stderr)
            sys.exit(1)

    # Get worktree information
    worktrees = get_worktree_info()
    if worktrees:
        for wt in worktrees:
            print(f"Worktree: {wt.get('path', 'unknown')}")
            print(f"  Branch: {wt.get('branch', 'detached')}")

    # Invoke climb.py with all arguments forwarded
    cmd = [sys.executable, str(climb_script)] + sys.argv[1:]
    print(f"Invoking: {' '.join(str(c) for c in cmd)}")

    result = subprocess.run(cmd)
    sys.exit(result.returncode)


if __name__ == "__main__":
    main()
