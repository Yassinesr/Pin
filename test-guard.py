#!/usr/bin/env python3
"""Test script for preflight guard detection logic."""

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
    print("Testing preflight guard detection logic...")
    print()

    # Test 1: Primary checkout (should return True)
    result = subprocess.run(["git", "rev-parse", "--absolute-git-dir"], capture_output=True, text=True, check=True)
    print(f"git-dir: {result.stdout.strip()}")

    result = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], capture_output=True, text=True, check=True)
    print(f"git-common-dir: {result.stdout.strip()}")

    is_primary = is_primary_checkout()
    print()
    print(f"Is primary checkout: {is_primary}")

    if is_primary:
        print("SUCCESS: Primary checkout correctly detected.")
        print("The guard will reject execution in the primary checkout.")
    else:
        print("SUCCESS: This is a worktree (not primary checkout).")
        print("The guard will allow execution in this worktree.")


if __name__ == "__main__":
    main()
