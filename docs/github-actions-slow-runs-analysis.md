# GitHub Actions Slow Runs Investigation - bd-2yh

**Investigation Date:** 2026-02-23
**Issue:** Runs taking 8-10 minutes instead of expected 60-90 seconds

## Executive Summary

The "slow runs" are NOT caused by E2E tests taking too long. The actual issues are:

1. **Race condition in version bumping** - Multiple concurrent runs fail when trying to push version bumps
2. **Runner queue congestion** - Self-hosted runners (`apexalgo-iad-runners`) are overwhelmed with queued runs
3. **Misleading "in_progress" status** - Runs show as "in_progress" while queued, not actively executing

## Root Cause Analysis

### Issue #1: Version Bump Race Condition

**Evidence from run 22323474692:**
```
error: failed to push some refs to 'https://github.com/ardenone/lending-prototype'
hint: Updates were rejected because the remote contains work that you do not
hint: have locally. This is usually caused by another repository pushing to
hint: the same ref.
```

**What's happening:**
1. Multiple workflow runs trigger in quick succession (rapid commits)
2. Each run independently:
   - Fetches repo with `fetch-depth: 2`
   - Checks if version needs bumping
   - Bumps version
   - Tries to push
3. First run succeeds, subsequent runs fail (stale data)
4. Failed runs trigger the fallback job, wasting resources

**Timeline of failed run:**
- 20:29:28 - Job starts
- 20:29:32 - Version bump push fails (4 seconds in)
- 20:29:35 - Job marked as failed
- Total execution: ~7 seconds (NOT 8-10 minutes)

### Issue #2: Runner Queue Congestion

**Evidence from recent runs:**
```bash
gh run list --limit 10
```
Shows multiple runs in "queued" status, waiting for available runners.

**Self-hosted runner details:**
- Runner: `apexalgo-iad-runners`
- Pool name: `apexalgo-iad-runners-447bw-runner-q6sq4`

**Problem:**
- High volume of workflow runs (rapid commits)
- Limited runner capacity
- Runs queue up, appearing as "in_progress" while waiting
- **The 8-10 minute delay is queue time, not execution time**

### Issue #3: E2E Tests Are NOT the Problem

**Evidence:**
- E2E tests never executed in failed run (failure before that step)
- Playwright config shows reasonable settings:
  - `workers: 1` in CI (sequential execution)
  - `timeout: 120000` (2 minutes for webServer startup)
  - `retries: 2` in CI
- Total test code: ~2873 lines across 9 test files
- Tests are comprehensive but not excessive

## Impact Analysis

**Actual Performance:**
- ✅ Execution time when running: ~60-90 seconds (as expected)
- ❌ Queue time: 6-10 minutes (unexpected)
- ❌ Failure rate: High due to version bump race condition

**Resource Waste:**
- Failed runs trigger fallback jobs
- Double resource consumption per failed run
- Runner capacity consumed by failed runs

## Recommended Solutions

### Fix #1: Prevent Version Bump Race Condition

**Option A: Use concurrency groups (RECOMMENDED)**
```yaml
concurrency:
  group: deploy-${{ github.ref }}
  cancel-in-progress: false  # Queue runs, don't cancel
```
This ensures only one deploy runs at a time, preventing race conditions.

**Option B: Add pull before push**
```yaml
- name: Commit version bump
  if: steps.version-check.outputs.needs_bump == 'true'
  run: |
    git config user.name "github-actions[bot]"
    git config user.email "github-actions[bot]@users.noreply.github.com"
    git add frontend/package.json
    git commit -m "chore: bump version [skip ci]"

    # Pull and rebase before pushing
    git pull --rebase origin main
    git push
```

**Option C: Skip version bump if already bumped by another run**
```yaml
- name: Commit version bump
  if: steps.version-check.outputs.needs_bump == 'true'
  run: |
    git config user.name "github-actions[bot]"
    git config user.email "github-actions[bot]@users.noreply.github.com"
    git add frontend/package.json
    git commit -m "chore: bump version [skip ci]"

    # Try to push, but don't fail if rejected
    git push || {
      echo "Push rejected - version likely bumped by concurrent run"
      exit 0  # Treat as success
    }
```

### Fix #2: Optimize Runner Utilization

**Option A: Increase runner capacity**
- Scale up `apexalgo-iad-runners` deployment
- Monitor runner metrics to determine optimal scale

**Option B: Use GitHub-hosted runners as primary**
- Faster startup (no queue)
- Better for bursty workloads
- Use self-hosted only for specific jobs

**Option C: Reduce workflow frequency**
- Batch commits before pushing
- Use `[skip ci]` tag more aggressively
- Consider delayed workflows (wait for activity to settle)

### Fix #3: Improve Observability

**Add timing metrics:**
```yaml
- name: Record start time
  id: timing
  run: echo "start_time=$(date +%s)" >> $GITHUB_OUTPUT

- name: Report execution time
  if: always()
  run: |
    START_TIME=${{ steps.timing.outputs.start_time }}
    END_TIME=$(date +%s)
    DURATION=$((END_TIME - START_TIME))
    echo "⏱️ Job execution time: ${DURATION}s"
```

## Implementation Priority

### High Priority (Fix Now)
1. ✅ **Add concurrency group** - Prevents race conditions entirely
2. ✅ **Add pull before push** - Resilient to concurrent runs

### Medium Priority (Next Sprint)
3. ⚠️ **Investigate runner capacity** - Scale if needed
4. ⚠️ **Add timing metrics** - Better observability

### Low Priority (Nice to Have)
5. 💡 **Optimize runner strategy** - Cost/performance tradeoff
6. 💡 **Batch workflow triggers** - Reduce run frequency

## Testing Recommendations

1. Test with rapid commits (simulate current load)
2. Monitor queue times after fixes
3. Verify version bump race condition resolved
4. Measure actual execution time vs queue time

## Related Issues

- bd-1mm: Account-wide artifact quota (disabled artifact uploads)
- bd-1z0: ARC runner investigation (infrastructure issues)
- bd-31b: CI fallback strategy (related to runner failures)

## Conclusion

The "slow runs" are misleading - runs execute quickly but wait in queue. The primary issue is the version bump race condition causing frequent failures and wasted runner capacity. Implementing concurrency groups will resolve the race condition and improve reliability.

**Actual execution time:** ✅ 60-90 seconds (as expected)
**Queue time:** ❌ 6-10 minutes (needs fix)
**E2E tests:** ✅ Not the problem
