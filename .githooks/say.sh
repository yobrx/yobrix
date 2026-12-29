# What the hooks share. Read by them, never started alone.

# Git tells a hook which repository it works on; the tests that make their own must not take it for theirs.
unset $(git rev-parse --local-env-vars)
start=$(date +%s)

# Leaves when there is nothing to check with: an editor may not know where Node is, and a new worktree has no packages yet.
ready() {
  command -v node > /dev/null || { echo "Node is not found: nothing can be checked."; exit 1; }
  [ -d node_modules ] || { echo "The packages are not there: npm ci"; exit 1; }
}

# finish <0 when all is well> <what does not happen otherwise>
finish() {
  took=$(($(date +%s) - start))
  if [ "$1" = 0 ]; then echo "All is well, in $took s."; exit 0; fi
  echo
  echo "$2 It took $took s."
  exit 1
}
