# GitHub Actions Artifact Storage Quota Investigation

**Date**: 2026-02-23
**Bead**: bd-1mm
**Status**: ❌ CRITICAL - Account-wide quota exceeded

## Problem Summary

GitHub Actions workflows failing with:
```
##[error]Failed to CreateArtifact: Artifact storage quota has been hit.
Unable to upload any new artifacts. Usage is recalculated every 6-12 hours.
```

**Most recent failure**: 2026-02-23T05:52:20Z in workflow run for lending-prototype

## Root Cause Analysis

### Key Finding: ACCOUNT-WIDE Quota

The artifact storage quota is **NOT per-repository** - it's **account-wide** across all repositories under the same GitHub user/organization.

### Current Storage Usage (Account-wide)

**Total repositories scanned**: 133
**Repositories with artifacts**: 29

**Top offenders by storage usage**:

| Repository | Artifact Count | Storage (MB) | Storage (GB) | Notes |
|-----------|----------------|--------------|--------------|-------|
| jedarden/transformers-predictions | 26 | 2,456,780,345 | **2,343,535 GB** | ⚠️ **2.3 PETABYTES** |
| jedarden/quiet | 6 | 329,540,229 | 314,316 GB | |
| ardenone/aravalli | 488 | 173,230,795 | 165,209 GB | |
| jedarden/ccdash | 268 | 138,852,758 | 132,465 GB | |
| jedarden/forge | 23 | 84,785,265 | 80,844 GB | |
| jedarden/CLASP | 1,378 | 76,235,492 | 72,722 GB | |
| ruvnet/ruv-FANN | 265 | 42,543,985 | 40,577 GB | |
| jedarden/jedarden.com | 30 | 33,194,780 | 31,665 GB | |
| jedarden/MANA | 11 | 30,613,239 | 29,201 GB | |

**Additional significant storage**:
- Multiple neural-trader forks: 3-3.3 GB each (14+ forks)
- ardenone/ardenone-cluster: 2,411,547 MB (2.3 GB) with 1,627 artifacts
- ardenone/transformer-runners: 366,918 MB (358 GB) with 376 artifacts

**This repository (lending-prototype)**:
- Artifacts: 0
- Storage: 0 MB
- ✅ Clean

### GitHub Actions Storage Limits

**Free tier limits** (per documentation):
- 500 MB of artifact storage
- 2 GB of package storage
- Usage recalculated every 6-12 hours

**Current account usage**: Exceeds free tier by **orders of magnitude** (~3+ TB total)

## Impact on lending-prototype

Even though this repository has **zero artifacts**, it cannot upload new artifacts because:
1. The quota is shared across the entire GitHub account
2. Other repositories (especially `jedarden/transformers-predictions` with 2.3 PB) have exhausted the quota
3. Cleanup of artifacts in other repos is required to restore functionality

## Attempted Solutions

### What was tried:
1. ✅ Checked this repo's artifact storage → **0 artifacts, clean**
2. ✅ Scanned account-wide usage → **Found massive usage in other repos**
3. ⏳ Workflow optimization (in progress)

### What won't work:
❌ Deleting artifacts from lending-prototype alone (already has 0)
❌ Reducing retention in this repo only (doesn't address root cause)
❌ Compressing artifacts in this repo (quota already exceeded by other repos)

## Required Actions

### Immediate (This Repo)
1. **Remove artifact upload** from workflow temporarily OR
2. **Make artifact upload more conditional** (e.g., only on critical failures)
3. **Reduce retention to 1 day** instead of 7 (if upload is kept)

### Critical (Account-wide) - **REQUIRES HUMAN DECISION**
1. **Delete artifacts from `jedarden/transformers-predictions`** (2.3 PB!)
2. Clean up `jedarden/quiet` (314 GB)
3. Clean up `ardenone/aravalli` (165 GB)
4. Clean up `jedarden/ccdash` (132 GB)
5. Clean up `jedarden/forge` (81 GB)
6. Clean up `jedarden/CLASP` (73 GB)

### Long-term Strategy Options

**Option 1: Aggressive Cleanup (RECOMMENDED)**
- Delete all artifacts older than 7 days across ALL repos
- Set max retention to 3 days globally
- Estimated savings: 3+ TB

**Option 2: Selective Repository Management**
- Archive/delete old repositories no longer in active use
- Keep only critical artifacts (last 3 runs per repo)
- Estimated savings: 2+ TB

**Option 3: Upgrade GitHub Plan**
- Upgrade to paid GitHub Actions plan with higher storage limits
- Pro: No data loss, immediate relief
- Con: Ongoing cost, doesn't address bloat

**Option 4: Migrate to External Storage**
- Upload artifacts to S3/GCS instead of GitHub
- Use GitHub Actions only for small test reports
- Pro: Unlimited storage, cheaper long-term
- Con: Requires workflow changes across repos

## Cleanup Commands (For Account-wide Fix)

```bash
# Delete all artifacts from a specific repo
gh api repos/jedarden/transformers-predictions/actions/artifacts --paginate | \
  jq -r '.artifacts[].id' | \
  xargs -I {} gh api -X DELETE repos/jedarden/transformers-predictions/actions/artifacts/{}

# Delete artifacts older than 7 days from a repo
gh api repos/jedarden/transformers-predictions/actions/artifacts --paginate | \
  jq -r --arg cutoff "$(date -d '7 days ago' -Iseconds)" \
  '.artifacts[] | select(.created_at < $cutoff) | .id' | \
  xargs -I {} gh api -X DELETE repos/jedarden/transformers-predictions/actions/artifacts/{}

# Bulk cleanup across all repos (DANGEROUS - requires confirmation)
gh api /user/repos --paginate | jq -r '.[].full_name' | while read repo; do
  echo "Cleaning $repo..."
  gh api repos/$repo/actions/artifacts --paginate 2>/dev/null | \
    jq -r --arg cutoff "$(date -d '7 days ago' -Iseconds)" \
    '.artifacts[] | select(.created_at < $cutoff) | .id' | \
    xargs -I {} gh api -X DELETE repos/$repo/actions/artifacts/{} 2>/dev/null
done
```

## Recommendations

### For lending-prototype (This Bead)
1. ✅ Temporarily disable artifact upload in workflow
2. ✅ Document findings for human review
3. ✅ Create blocker bead for account-wide cleanup

### For Account Owner (HUMAN DECISION REQUIRED)
1. 🔴 **URGENT**: Delete artifacts from `jedarden/transformers-predictions` (2.3 PB)
2. 🟠 **HIGH**: Clean up top 5 repos (>50 GB each)
3. 🟡 **MEDIUM**: Review and archive unused repos
4. 🟢 **LOW**: Consider GitHub Actions plan upgrade if storage is needed

## Next Steps

1. Update workflow to disable artifact upload temporarily
2. Create human bead for account-wide cleanup decision
3. Add dependency from this bead to human bead
4. Wait for human decision on cleanup strategy

## References

- [GitHub Actions billing documentation](https://docs.github.com/en/billing/managing-billing-for-github-actions/about-billing-for-github-actions#calculating-minute-and-storage-spending)
- [Managing artifacts](https://docs.github.com/en/actions/managing-workflow-runs/removing-workflow-artifacts)
- Workflow file: `.github/workflows/deploy-pages.yml` (lines 83-89)
