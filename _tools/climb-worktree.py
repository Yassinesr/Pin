#!/usr/bin/env python3
"""Isolated worktree wrapper for Hill Climb operations.

Enforces execution in a Git worktree to protect the primary checkout.
Usage: python _tools/climb-worktree.py <climb-name> <command> [args...]

Examples:
    python _tools/climb-worktree.py ts-strict init --goal "..." --check "..."
    python _tools/climb-worktree.py ts-strict try

The worktree is automatically created at _factory/_worktrees/<climb-name>
and deleted on completion or failure.
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path


def run(cmd, cwd=None, check=True):
    """Run a command and return the result."""
    result = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if check and result.returncode:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}\n{result.stderr}")
    return result


def main():
    if len(sys.argv) < 3:
        print("Usage: python _tools/climb-worktree.py <climb-name> <command> [args...]")
        sys.exit(1)

    climb_name = sys.argv[1]
    command = sys.argv[2]
    args = sys.argv[3:]

    repo_root = Path(__file__).resolve().parent.parent
    worktree_path = repo_root / "_factory" / "_worktrees" / climb_name

    # Check we're not on the climb branch already
    os.chdir(repo_root)
    result = run(["git", "branch", "--show-current"], check=False)
    current_branch = result.stdout.strip()

    if current_branch.startswith("climb/"):
        print(f"Error: Already on a climb branch ({current_branch}).")
        sys.exit(1)

    # Clean up any existing worktree for this climb
    if worktree_path.exists():
        print(f"Cleaning up existing worktree at {worktree_path}...")
        run(["git", "worktree", "remove", str(worktree_path)], cwd=repo_root, check=False)
        shutil.rmtree(worktree_path, ignore_errors=True)

    # Create the worktree
    print(f"Creating worktree at {worktree_path}...")
    run([
        "git", "worktree", "add",
        "--detach",
        str(worktree_path)
    ], cwd=repo_root)

    try:
        # Check if climb.py exists
        climb_script = worktree_path / ".claude" / "skills" / "hill-climb" / "scripts" / "climb.py"
        if not climb_script.exists():
            # Need to checkout the branch first
            climb_branch = f"climb/{climb_name}"
            print(f"Creating climb branch: {climb_branch}")
            run(["git", "checkout", "-b", climb_branch], cwd=worktree_path)
            # Copy hill-climb skill to worktree
            skill_src = repo_root / ".claude" / "skills" / "hill-climb"
            skill_dst = worktree_path / ".claude" / "skills" / "hill-climb"
            if skill_src.exists():
                print("Copying Hill Climb skill to worktree...")
                shutil.copytree(skill_src, skill_dst, dirs_exist_ok=True)

        # Run the command
        cmd_path = climb_script if climb_script.exists() else (
            worktree_path / ".claude" / "skills" / "hill-climb" / "scripts" / "climb.py"
        )
        cmd = ["python3", str(cmd_path), command] + args
        print(f"Running: {' '.join(str(c) for c in cmd)}")
        result = run(cmd, cwd=worktree_path, check=False)

        if result.returncode == 0:
            print(result.stdout)
        else:
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            sys.exit(result.returncode)

    finally:
        # Clean up the worktree
        print(f"Cleaning up worktree at {worktree_path}...")
        run(["git", "worktree", "remove", str(worktree_path)], cwd=repo_root, check=False)
        shutil.rmtree(worktree_path, ignore_errors=True)


if __name__ == "__main__":
    main()
