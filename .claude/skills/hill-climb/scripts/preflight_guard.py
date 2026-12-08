#!/usr/bin/env python3
"""Preflight guard for Hill Climb execution.

Validates that execution is from a linked worktree (not primary checkout).
Invokes the pinned upstream climb.py with arguments forwarded unchanged.
Preserves stdout, stderr and exit status.

Never creates, deletes, resets or cleans worktrees.
Never deletes files or directories.
Never modifies Git branches.
"""

import subprocess
import sys
from pathlib import Path


def is_primary_checkout():
    """
    Detect primary checkout by comparing git directories.

    In a linked worktree:
    - .git is a file pointing to commondir
    - git-common-dir returns the shared objects directory

    In the primary checkout:
    - .git is a directory
    - git-common-dir equals git-dir

    Returns True if we're in the primary checkout, False if in a linked worktree.
    """
    try:
        # Get the absolute path to .git directory
        result = subprocess.run(
            ["git", "rev-parse", "--absolute-git-dir"],
            capture_output=True,
            text=True,
            check=True
        )
        git_dir = Path(result.stdout.strip()).resolve()

        # Get the absolute path to the common directory
        result = subprocess.run(
            ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
            capture_output=True,
            text=True,
            check=True
        )
        git_common_dir = Path(result.stdout.strip()).resolve()

        # In primary checkout, git-dir and git-common-dir are the same
        # In a linked worktree, git-dir points to a per-worktree location
        # and git-common-dir points to the shared objects directory
        return git_dir == git_common_dir
    except subprocess.CalledProcessError as e:
        print(f"Error: Git command failed: {e.stderr.strip()}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error: Failed to detect worktree: {e}", file=sys.stderr)
        sys.exit(1)


def main():
    # Get script directory (where this guard and climb.py are located)
    script_dir = Path(__file__).resolve().parent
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

    # Verify we're in a linked worktree by checking .git is a file
    git_dir = Path(".git")
    if not git_dir.exists():
        print("Error: Not in a Git repository.", file=sys.stderr)
        sys.exit(1)
    if not git_dir.is_file():
        # Could still be a worktree with .git as directory pointing elsewhere
        # Check if it's a gitdir file (for worktrees created before 2.5)
        try:
            with open(git_dir, 'r') as f:
                content = f.read().strip()
                if content.startswith("gitdir:"):
                    # This is a gitdir file, we're in a worktree
                    pass
                else:
                    print("Error: .git is not a valid git directory or worktree reference.", file=sys.stderr)
                    sys.exit(1)
        except Exception:
            print("Error: Cannot read .git directory.", file=sys.stderr)
            sys.exit(1)

    # Get worktree information for logging
    try:
        result = subprocess.run(
            ["git", "worktree", "list", "--porcelain"],
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            worktree_path = None
            branch = None
            for line in result.stdout.strip().split('\n'):
                if line.startswith('worktree '):
                    worktree_path = line[len('worktree '):].strip()
                elif line.startswith('HEAD '):
                    head = line[len('HEAD '):].strip()
                    branch = head if not head.startswith("ref:") else head[4:]
                elif line.startswith('branch '):
                    branch = line[len('branch '):].strip()
            if worktree_path:
                print(f"Worktree: {worktree_path}")
                if branch:
                    print(f"  Branch: {branch}")
    except Exception:
        # Non-fatal, just don't print worktree info
        pass

    # Invoke climb.py with all arguments forwarded
    cmd = [sys.executable, str(climb_script)] + sys.argv[1:]
    print(f"Invoking: {' '.join(str(c) for c in cmd)}")

    result = subprocess.run(cmd)
    sys.exit(result.returncode)


if __name__ == "__main__":
    main()
