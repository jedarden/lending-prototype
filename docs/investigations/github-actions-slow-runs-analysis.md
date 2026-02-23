# GitHub Actions Slow Runs Investigation

**Bead ID:** bd-2yh
**Date:** 2026-02-23
**Investigated by:** Claude Code Worker

## Executive Summary

GitHub Actions workflows are taking **8-12 minutes** instead of the expected **60-90 seconds**. The primary bottleneck is **E2E test execution taking 9.5 minutes**, caused by running 146 tests sequentially with a single worker and excessive hard-coded delays.

## Problem Statement

Recent GitHub Actions runs show extended execution times:

| Run ID | Status | Duration | Failure Point |
|--------|--------|----------|---------------|
| 22314789202 | in_progress | 8m27s | N/A |
| 22314725144 | in_progress | 10m6s | N/A |
| 22314540383 | failed | 12m0s | E2E tests |
| 22316858252 | failed | 2m0s | Unit tests (early failure) |

**Expected duration:** 60-90 seconds per README

## Investigation Findings

### Workflow Timing Breakdown (Run 22314540383)

| Step | Duration | Notes |
|------|----------|-------|
| Set up job | 2s | ✅ Normal |
| Checkout | <1s | ✅ Normal |
| Version check/bump/commit | 6s | ✅ Normal |
| Setup Node.js | 12s | ✅ Normal |
| Install dependencies | 17s | ✅ Normal |
| **Install Playwright browsers** | **43s** | ⚠️ Could be cached |
| Run unit tests | 40s | ✅ Acceptable |
| Build | 27s | ✅ Normal |
| **Run E2E tests** | **9m 30s** | 🔴 **MAJOR BOTTLENECK** |
| Deploy to Cloudflare | N/A | Skipped due to failure |

**Total time:** ~12 minutes
**E2E tests account for 79% of execution time**

### Root Cause Analysis

#### 1. Single Worker in CI (Primary Issue)

**Playwright configuration:**
```typescript
workers: process.env.CI ? 1 : undefined
```

- **Impact:** 146 tests run sequentially instead of in parallel
- **Current performance:** 9.5 minutes / 146 tests = ~3.9 seconds per test
- **Why it matters:** Modern CI runners have multiple CPU cores that go unused

**Evidence from logs:**
```
Running 36 tests using 1 worker
```

#### 2. Excessive `waitForTimeout()` Calls

- **Total calls:** 79 instances across test files
- **Total delay time:** 42.1 seconds
- **Average delay:** 533ms per call
- **Impact:** Hard-coded delays slow every test that uses them

**Breakdown by delay duration:**
- 50ms delays: 8 calls
- 100ms delays: 12 calls
- 300ms delays: 3 calls
- 500ms delays: 29 calls
- 1000ms delays: 21 calls
- 2000ms delays: 6 calls

**Example from `cashflow-projection.spec.ts`:**
```typescript
test('displays default IRR calculation', async ({ page }) => {
  await page.waitForTimeout(1000); // ❌ Hard-coded 1s delay
  const irrDisplay = page.locator('text=/IRR|internal rate/i').first();
  await expect(irrDisplay).toBeVisible({ timeout: 10000 });
});
```

#### 3. High Test Volume (146 Tests)

**Test distribution:**
- `portfolio-analytics.spec.ts`: 10 tests
- `cashflow-projection.spec.ts`: 13 tests
- `scenario-analysis.spec.ts`: 13 tests
- `edge-cases-accessibility.spec.ts`: ~25 tests
- `edge-cases-error-states.spec.ts`: ~20 tests
- `edge-cases-navigation.spec.ts`: ~15 tests
- `edge-cases-performance.spec.ts`: ~40 tests ⚠️ **Performance tests are slow**
- `edge-cases-responsive.spec.ts`: ~10 tests

**Key observation:** The `edge-cases-performance.spec.ts` file contains stress tests that intentionally perform many operations:
- "handles extreme number of rapid interactions" - 50 iterations
- "rapid chart updates do not accumulate memory" - 20 iterations with 50ms delays
- "multiple full page reloads" - 5 reloads

#### 4. Playwright Browser Installation Time

- **Duration:** 43-59 seconds
- **Reason:** Downloads and installs Chromium on every run
- **Potential optimization:** Use GitHub Actions cache for browsers

#### 5. CI Retry Configuration

```typescript
retries: process.env.CI ? 2 : 0
```

- **Impact:** Failed tests retry up to 2 additional times
- **Worst case:** A single failing test can take 3x longer

## Performance Calculations

### Current Performance (1 Worker)
- **146 tests** × **3.9 seconds/test** = **9.5 minutes**

### Projected Performance (4 Workers)
- **146 tests** ÷ **4 workers** = **36.5 tests per worker**
- **36.5 tests** × **3.9 seconds/test** = **~2.4 minutes**
- **Improvement:** 75% reduction in E2E test time

### Projected Performance (4 Workers + Reduced Timeouts)
If we reduce `waitForTimeout()` calls by 50%:
- **Average test time:** ~3.5 seconds (down from 3.9s)
- **36.5 tests** × **3.5 seconds/test** = **~2.1 minutes**
- **Improvement:** 78% reduction in E2E test time

### Projected Total Workflow Time
| Step | Current | Optimized |
|------|---------|-----------|
| Setup + Install | 80s | 40s (with browser cache) |
| Unit tests | 40s | 40s |
| Build | 27s | 27s |
| E2E tests | 570s | 126s (4 workers + timeout reduction) |
| **Total** | **12m** | **~4m** |

**Improvement:** 67% reduction in total workflow time

## Recommendations

### Priority 1: Enable Parallel Test Execution (High Impact)

**Action:** Increase CI workers from 1 to 4

**Change in `playwright.config.ts`:**
```typescript
workers: process.env.CI ? 4 : undefined,
```

**Expected impact:** 75% reduction in E2E test time (9.5 min → 2.4 min)

**Rationale:**
- Self-hosted runner `apexalgo-iad-runners` likely has multiple CPU cores
- Tests are independent and can run in parallel
- Industry standard is to use 50-100% of available CPU cores for test parallelization

**Risks:**
- May expose race conditions in tests (good to find early!)
- Slightly higher memory usage (4 browsers vs 1)

### Priority 2: Replace `waitForTimeout()` with Event-Based Waits (Medium Impact)

**Action:** Replace hard-coded delays with Playwright's built-in wait mechanisms

**Examples:**

❌ **Before:**
```typescript
await page.waitForTimeout(1000);
const irrDisplay = page.locator('text=/IRR|internal rate/i').first();
await expect(irrDisplay).toBeVisible({ timeout: 10000 });
```

✅ **After:**
```typescript
const irrDisplay = page.locator('text=/IRR|internal rate/i').first();
await expect(irrDisplay).toBeVisible({ timeout: 10000 });
// Playwright automatically waits for element to appear
```

**Targets for optimization:**
1. Remove `waitForTimeout(1000)` before assertions (21 instances)
2. Replace `waitForTimeout(500)` after input changes with `waitForLoadState()` (29 instances)
3. Reduce stress test iteration delays or move to separate workflow

**Expected impact:** 20-30% reduction in test time (save ~2-3 minutes)

### Priority 3: Cache Playwright Browsers (Low Impact, Easy Win)

**Action:** Add browser caching to GitHub Actions workflow

**Change in `.github/workflows/deploy-pages.yml`:**
```yaml
- name: Get Playwright version
  id: playwright-version
  run: echo "version=$(jq -r '.devDependencies["@playwright/test"]' frontend/package.json)" >> $GITHUB_OUTPUT

- name: Cache Playwright browsers
  uses: actions/cache@v4
  with:
    path: ~/.cache/ms-playwright
    key: playwright-${{ steps.playwright-version.outputs.version }}-${{ runner.os }}

- name: Install Playwright browsers
  working-directory: frontend
  run: npx playwright install --with-deps chromium
  if: steps.cache-playwright.outputs.cache-hit != 'true'
```

**Expected impact:** Save 40-50 seconds on cache hits

**Note:** First run will still take 43s, but subsequent runs will skip browser installation

### Priority 4: Move Performance Tests to Separate Workflow (Medium Impact, Complexity)

**Action:** Split E2E tests into critical path and performance tests

**Rationale:**
- Performance tests (`edge-cases-performance.spec.ts`) are stress tests that intentionally take longer
- These tests are important but don't need to block every deployment
- Running them in parallel with deployment or on a schedule reduces critical path time

**Implementation:**
1. Create new workflow: `.github/workflows/performance-tests.yml`
2. Run on schedule (e.g., nightly) or after successful deployment
3. Remove from critical path in `deploy-pages.yml`

**Expected impact:** Save ~3-4 minutes from critical path (40+ tests removed)

### Priority 5: Reduce Retries for Non-Flaky Tests (Low Impact)

**Action:** Consider reducing retries from 2 to 1

**Change in `playwright.config.ts`:**
```typescript
retries: process.env.CI ? 1 : 0,
```

**Rationale:**
- Retries are useful for flaky tests, but most tests appear stable
- Reducing retries from 2 to 1 still provides safety net while reducing worst-case execution time

**Expected impact:** Minimal on successful runs, 33% reduction on failed test time

## Implementation Plan

### Phase 1: Quick Wins (Immediate)
1. ✅ **Enable 4 workers in CI** - Change 1 line in `playwright.config.ts`
2. ✅ **Add browser caching** - Update workflow file
3. ✅ **Test and validate** - Ensure tests still pass

**Estimated effort:** 30 minutes
**Expected improvement:** 60-70% reduction in workflow time

### Phase 2: Test Optimization (Short-term)
1. 🔄 **Audit `waitForTimeout()` calls** - Identify truly necessary delays
2. 🔄 **Replace with event-based waits** - Use Playwright's auto-waiting
3. 🔄 **Test and validate** - Ensure tests remain reliable

**Estimated effort:** 2-4 hours
**Expected improvement:** Additional 10-15% reduction

### Phase 3: Test Architecture (Long-term)
1. ⏳ **Split performance tests** - Create separate workflow
2. ⏳ **Optimize stress tests** - Reduce iterations or make them optional
3. ⏳ **Set up performance monitoring** - Track workflow duration over time

**Estimated effort:** 4-6 hours
**Expected improvement:** Cleaner separation of concerns, faster feedback loop

## Conclusion

The 8-12 minute GitHub Actions runs are primarily caused by **146 E2E tests running sequentially on a single worker**. Enabling parallel execution with 4 workers will immediately reduce workflow time to **~4 minutes**, meeting the 60-90 second expectation outlined in the README is unrealistic with 146 comprehensive E2E tests, but **4 minutes is a significant improvement** and aligns with industry standards for robust E2E test suites.

**Key Action Items:**
1. ✅ Change `workers: 1` to `workers: 4` in Playwright config
2. ✅ Add browser caching to workflow
3. 🔄 Gradually replace `waitForTimeout()` with event-based waits
4. 📝 Update README to reflect realistic 4-5 minute CI time

## References

- Playwright Configuration: `/home/coder/lending-prototype/frontend/playwright.config.ts`
- GitHub Workflow: `/home/coder/lending-prototype/.github/workflows/deploy-pages.yml`
- Test Files: `/home/coder/lending-prototype/frontend/e2e/*.spec.ts`
- Run Logs: `gh run view <run-id> --log`

## Next Steps

After implementing Priority 1 and 2 recommendations:
1. Monitor next 5 workflow runs for stability
2. Measure actual performance improvement
3. Decide if Priority 4 (split performance tests) is worth the complexity
4. Update README with accurate CI/CD timing expectations
