#!/usr/bin/env bash
# Run scripts/sync-from-template.mjs across every private repo that carries it.
# One template change then becomes a reviewable pull request per repo instead of a hand-run loop.

# This script is deliberately not listed in template-manifest.json.
# It drives the sync from outside, so it should not be copied into the repos it operates on.

# Usage:
#   bash scripts/sync-template-fanout.sh                    # dry run, no writes.
#   bash scripts/sync-template-fanout.sh --apply            # commit, push, open pull requests.
#   bash scripts/sync-template-fanout.sh --repo resale-toolkit   # one repo.
#   bash scripts/sync-template-fanout.sh --drop-renovate --apply.

# --drop-renovate deletes renovate.json (and the .github/ variants) in any repo
# that also has, or is about to get, a .github/dependabot.yml.
# That is the "one bot per repo" pass.
# Dependabot is the keeper, so Renovate goes.

# Each repo is cloned fresh into a temp dir, so your working copies are never touched.
# Repos that already have an open chore/template-sync pull request are reported and skipped rather than force-pushed.
set -euo pipefail

apply=0
only=""
drop_renovate=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --apply) apply=1 ;;
    --drop-renovate) drop_renovate=1 ;;
    --repo) only="${2:?--repo needs a name}"; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
  shift
done

owner=olitreadwell
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Run the template's own sync script inside each clone rather than the copy the
# repo already has. A repo whose script predates a manifest feature would
# otherwise evaluate the new conditions with the old logic for one whole run.
sync_src="$work/sync-from-template.mjs"
if [[ -n "${TEMPLATE_URL:-}" && -f "${TEMPLATE_URL}/scripts/sync-from-template.mjs" ]]; then
  cp "${TEMPLATE_URL}/scripts/sync-from-template.mjs" "$sync_src"
else
  # TEMPLATE_REF defaults to the repo's default branch. Set it to a branch name
  # to fan out a change that has not merged yet.
  ref="${TEMPLATE_REF:-}"
  if ! gh api "/repos/$owner/template/contents/scripts/sync-from-template.mjs${ref:+?ref=$ref}" \
       --jq '.content' 2>/dev/null | base64 --decode > "$sync_src"; then
    echo "could not fetch the template sync script" >&2
    exit 1
  fi
fi

dep_src="$work/dependabot.yml"
if [[ -n "${TEMPLATE_URL:-}" && -f "${TEMPLATE_URL}/.github/dependabot.yml" ]]; then
  cp "${TEMPLATE_URL}/.github/dependabot.yml" "$dep_src"
else
  if ! gh api "/repos/$owner/template/contents/.github/dependabot.yml${ref:+?ref=$ref}" \
       --jq '.content' 2>/dev/null | base64 --decode > "$dep_src"; then
    echo "could not fetch the template dependabot config" >&2
    exit 1
  fi
fi

if [[ -n "$only" ]]; then
  repos="$only"
else
  repos=$(gh repo list "$owner" --limit 400 \
    --json name,isArchived,visibility \
    --jq '.[] | select(.isArchived == false and .visibility == "PRIVATE") | .name')
fi

changed=0
skipped=0
failed=0
dropped=0

for repo in $repos; do
  dir="$work/$repo"
  if ! git clone --quiet --depth 1 "https://github.com/$owner/$repo.git" "$dir" 2>/dev/null; then
    echo "clone failed      $repo"
    failed=$((failed + 1))
    continue
  fi
  if [[ ! -f "$dir/scripts/sync-from-template.mjs" ]]; then
    echo "no sync script    $repo"
    skipped=$((skipped + 1))
    continue
  fi
  cp "$sync_src" "$dir/scripts/sync-from-template.mjs"
  if gh pr list --repo "$owner/$repo" --head chore/template-sync --state open \
       --json url --jq '.[0].url' 2>/dev/null | grep -q .; then
    echo "sync pull request already open  $repo"
    skipped=$((skipped + 1))
    continue
  fi

  renovate_files=()
  for f in renovate.json renovate.json5 .github/renovate.json .github/renovate.json5; do
    [[ -f "$dir/$f" ]] && renovate_files+=("$f")
  done

  if [[ "$apply" == "1" ]]; then
    out=$(cd "$dir" && node scripts/sync-from-template.mjs --apply 2>&1) || true
    synced=1
    grep -q 'in sync' <<<"$out" && synced=0

    bot_note=""
    if [[ "$drop_renovate" == "1" && ${#renovate_files[@]} -gt 0 ]]; then
      # The sync only creates chore/template-sync when it has files to write.
      # A repo that is otherwise in sync still needs the branch made here.
      on_sync_branch=0
      if [[ "$(cd "$dir" && git symbolic-ref --short HEAD)" == "chore/template-sync" ]]; then
        on_sync_branch=1
      else
        (cd "$dir" && git checkout -q -b chore/template-sync)
      fi
      if [[ ! -f "$dir/.github/dependabot.yml" && -f "$dir/package.json" ]]; then
        mkdir -p "$dir/.github"
        cp "$dep_src" "$dir/.github/dependabot.yml"
        bot_note=" (dependabot.yml added)"
      fi
      (cd "$dir" && git rm -q -- "${renovate_files[@]}")
      # git rm stages the deletions. The copy above is still untracked.
      (cd "$dir" && git add -A)
      if [[ "$on_sync_branch" == "1" ]]; then
        (cd "$dir" && git commit -q --amend --no-edit)
      else
        # Nothing to amend: the branch has no sync commit yet, and amending the
        # base branch's tip would rewrite an unrelated commit.
        (cd "$dir" && git commit -q -m 'chore: sync template files')
      fi
      dropped=$((dropped + 1))
      bot_note="renovate removed${bot_note}"
    fi

    if [[ "$synced" == "0" && -z "$bot_note" ]]; then
      echo "already in sync   $repo"
      skipped=$((skipped + 1))
    else
      base=$(cd "$dir" && git symbolic-ref --short refs/remotes/origin/HEAD | sed 's|^origin/||')
      # A merged sync pull request leaves chore/template-sync behind on the remote.
      # There is no open pull request for it (checked above), so it is stale.
      # A plain push would be rejected as a non-fast-forward.
      if gh api "/repos/$owner/$repo/git/refs/heads/chore/template-sync" --jq '.ref' >/dev/null 2>&1; then
        gh api -X DELETE "/repos/$owner/$repo/git/refs/heads/chore/template-sync" >/dev/null 2>&1 || true
      fi
      if ! (cd "$dir" && git push -q -u origin chore/template-sync 2>/dev/null); then
        echo "push failed       $repo"
        failed=$((failed + 1))
        continue
      fi
      pr_url=$(cd "$dir" && gh pr create --base "$base" --head chore/template-sync \
        --title 'chore: sync template files' \
        --body "Automated sync from the starter template (\`scripts/sync-template-fanout.sh\`). Review and merge." 2>&1 | tail -1) || true
      if grep -q '^https://' <<<"$pr_url"; then
        echo "pull request opened  $repo  $pr_url ${bot_note:+[$bot_note]}"
        changed=$((changed + 1))
      else
        echo "FAILED            $repo"
        sed -n '1,4p' <<<"$pr_url" | sed 's/^/                  /'
        failed=$((failed + 1))
      fi
    fi
  else
    out=$(cd "$dir" && node scripts/sync-from-template.mjs 2>&1) || true
    drops=""
    if [[ "$drop_renovate" == "1" && ${#renovate_files[@]} -gt 0 ]]; then
      drops=" would drop: ${renovate_files[*]}"
    fi
    if grep -q 'in sync' <<<"$out" && [[ -z "$drops" ]]; then
      echo "already in sync   $repo"
      skipped=$((skipped + 1))
    else
      count=$(grep -cE '^  (UPDATE|CREATE|DELETE)' <<<"$out" || true)
      echo "would change      $repo  ($count files)$drops"
      changed=$((changed + 1))
    fi
  fi
done

echo
if [[ "$apply" == "1" ]]; then
  echo "PRs opened: $changed   renovate dropped: $dropped   skipped: $skipped   failed: $failed"
else
  echo "dry run: $changed repos would change, $skipped skipped, $failed failed"
  echo "re-run with --apply to commit, push and open the PRs"
fi
