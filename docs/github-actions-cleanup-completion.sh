#!/bin/bash
# GitHub Actions Artifact Cleanup - Completion Script
# Continues cleanup from where the initial run stopped due to rate limits
#
# Phase 1 Results:
#   - transformers-predictions: 26 artifacts deleted (~2.6 GB)
#   - Other repositories: 4,546 artifacts deleted
#   - Stopped at: ruvnet/claude-flow (repo #122/131)
#
# This script:
#   - Resumes from ruvnet/claude-flow
#   - Adds rate limiting (sleep between deletions)
#   - Processes remaining repos (#122-131)

set -euo pipefail

echo "========================================="
echo "GitHub Actions Artifact Cleanup - Phase 2"
echo "========================================="
echo ""

# Configuration
CUTOFF_DATE=$(date -d '7 days ago' -Iseconds 2>/dev/null || date -v-7d -Iseconds 2>/dev/null)
RATE_LIMIT_DELAY=0.1  # Sleep 0.1s between API calls to avoid rate limits

echo "Configuration:"
echo "  Cutoff date: $CUTOFF_DATE"
echo "  Rate limit delay: ${RATE_LIMIT_DELAY}s between deletions"
echo ""

# Repositories to process (starting from where we stopped)
REPOS_TO_PROCESS=(
  "ruvnet/claude-flow"
  "SAMWorkshop/neural-trader-base"
  "smadarGazit/neural-trader"
  "solomonwzs/stock-price-prediction"
  "sri-desai/claude-neural-trader-2"
  "thales-markets/neural-trader"
  "tosbourn/neural-trader"
  "victorisena/neural-trader"
  "wcrvt/claude-neural-trader"
)

total_deleted=0
total_failed=0

for repo in "${REPOS_TO_PROCESS[@]}"; do
  echo "Processing $repo..."

  # Get artifacts older than cutoff date
  artifacts=$(gh api "repos/$repo/actions/artifacts" --paginate 2>/dev/null | \
    jq -r --arg cutoff "$CUTOFF_DATE" '.artifacts[] | select(.created_at < $cutoff) | .id' 2>/dev/null || true)

  if [ -z "$artifacts" ]; then
    echo "  No old artifacts found"
    echo ""
    continue
  fi

  artifact_count=$(echo "$artifacts" | wc -l)
  echo "  Found $artifact_count old artifact(s) to delete"

  deleted=0
  failed=0

  for id in $artifacts; do
    if gh api -X DELETE "repos/$repo/actions/artifacts/$id" 2>/dev/null; then
      ((deleted++))
      ((total_deleted++))

      # Progress indicator every 100 deletions
      if (( deleted % 100 == 0 )); then
        echo "    Deleted $deleted/$artifact_count..."
      fi

      # Rate limiting
      sleep "$RATE_LIMIT_DELAY"
    else
      ((failed++))
      ((total_failed++))
    fi
  done

  echo "  Deleted $deleted artifact(s) from $repo"
  if [ $failed -gt 0 ]; then
    echo "  Failed: $failed artifact(s)"
  fi
  echo ""
done

echo "========================================="
echo "Cleanup Summary - Phase 2:"
echo "  Total artifacts deleted: $total_deleted"
echo "  Total failures: $total_failed"
echo "========================================="
echo ""
echo "Combined with Phase 1 results:"
echo "  Phase 1: 4,572 artifacts deleted"
echo "  Phase 2: $total_deleted artifacts deleted"
echo "  TOTAL: $((4572 + total_deleted)) artifacts deleted"
echo "========================================="
