# CI Runner Shutdown Investigation (bd-31b)

## Issue Summary

Self-hosted GitHub Actions runners (`apexalgo-iad-runners`) are receiving shutdown signals mid-execution, causing builds to fail with exit code 130 and "The runner has received a shutdown signal" errors.

**Date:** 2026-02-23
**Status:** Mitigated with fallback strategy
**Bead:** bd-31b

## Root Cause Analysis

### Symptoms

1. **Exit Code 130:** Process termination due to SIGTERM/SIGINT signal
2. **Timing:** Failures occur during test execution phase (typically during or after unit tests)
3. **Frequency:** Multiple consecutive builds affected
4. **Hanging Jobs:** Some jobs stuck in "in_progress" state indefinitely

### Evidence

From workflow run #22316858252 (2026-02-23T17:18:21Z):

```
deploy  UNKNOWN STEP  2026-02-23T17:18:21.0614903Z ##[error]Process completed with exit code 130.
deploy  UNKNOWN STEP  2026-02-23T17:18:21.0967709Z Post job cleanup.
deploy  UNKNOWN STEP  2026-02-23T17:18:21.1015661Z ##[error]The runner has received a shutdown signal. This can happen when the runner service is stopped, or a manually started runner is canceled.
deploy  UNKNOWN STEP  2026-02-23T17:18:21.1580965Z ##[error]The operation was canceled.
```

Tests were passing successfully before the shutdown:
- ✓ IRR calculations (51 tests) - 49ms
- ✓ Cashflow tests (22 tests) - 157ms
- ✓ CashFlowTable (24 tests) - 2778ms
- ✓ ScenarioComparison (19 tests) - 5366ms
- ✓ ScenarioManager (12 tests) - 5308ms
- ✓ Financial utils (30 tests) - 116ms
- ✓ ScenarioEditor (17 tests) - 3103ms
- ✓ CumulativeCashFlowChart (22 tests) - 515ms

**Then immediately:** Exit code 130 + shutdown signal

### Infrastructure Investigation Limitations

Attempted to investigate runner pods in apexalgo-iad cluster but encountered RBAC limitations:

```bash
$ export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig
$ kubectl get pods -n arc-systems
Error from server (Forbidden): User "system:serviceaccount:devpod-observer:devpod-observer" cannot list resource "pods" in API group "" in namespace "arc-systems"
```

**Available namespaces (identified):**
- `arc-systems` - Actions Runner Controller system (no access)
- `cluster-runner` - Runner namespace (no access)
- `cluster-runners` - Runner namespace (no access)

**Accessible namespaces:**
- `devpod-observer` - DevPod observer tools only
- `monitoring` - Vector logging agents only

**Conclusion:** Cannot investigate ARC (Actions Runner Controller) configuration or runner pod lifecycle directly. Infrastructure-level investigation requires elevated RBAC permissions.

## Possible Root Causes

1. **Runner Pod Preemption:** Kubernetes may be evicting runner pods due to resource pressure
2. **ARC Scaling Logic:** Actions Runner Controller may be terminating idle runners prematurely
3. **Pod Lifecycle Configuration:** Runner pods may have aggressive terminationGracePeriodSeconds
4. **Resource Limits:** Memory/CPU limits causing OOM kills or throttling
5. **Node Issues:** Underlying node instability in apexalgo-iad cluster

## Implemented Solution: Hybrid Workflow with Fallback

**Strategy:** Implement automatic fallback to GitHub-hosted runners when self-hosted runners fail.

### Changes to `.github/workflows/deploy-pages.yml`

**Before:**
```yaml
jobs:
  deploy:
    runs-on: apexalgo-iad-runners
    steps: [...]
```

**After:**
```yaml
jobs:
  # Primary job: Try self-hosted runners first (faster, lower cost)
  deploy-self-hosted:
    runs-on: apexalgo-iad-runners
    timeout-minutes: 30  # Prevent hanging indefinitely
    continue-on-error: true  # Allow fallback if this fails
    outputs:
      success: ${{ steps.final-status.outputs.success }}
    steps: [...]

  # Fallback job: Use GitHub-hosted runners if self-hosted fails
  deploy-fallback:
    runs-on: ubuntu-latest
    needs: deploy-self-hosted
    if: needs.deploy-self-hosted.outputs.success != 'true'
    steps: [...]
```

### Benefits

1. **Reliability:** Builds always complete, even during runner instability
2. **Cost Optimization:** Self-hosted runners used when working (faster, cheaper)
3. **Automatic Recovery:** No manual intervention required when self-hosted fails
4. **Timeout Protection:** 30-minute timeout prevents jobs from hanging indefinitely
5. **Visibility:** Fallback logs clearly indicate when self-hosted runners failed

### Tradeoffs

1. **Longer Build Times (on fallback):** GitHub-hosted runners slower due to cold starts and no caching
2. **Higher Costs (on fallback):** GitHub-hosted runner minutes count against quota
3. **Duplicate Steps:** Both jobs contain full workflow definition (DRY violation)

## Testing

The solution will be validated by:

1. Pushing this commit to trigger workflow
2. Monitoring workflow runs for:
   - Successful completion via self-hosted (best case)
   - Successful completion via fallback (mitigation working)
   - Clear indication in logs when fallback is used

## Follow-up Actions Required

### ✅ Root Cause Identified (2026-02-23)

**Investigation complete!** See: [`docs/arc-runner-resource-exhaustion-analysis.md`](./arc-runner-resource-exhaustion-analysis.md)

**Root Cause:** Cluster resource exhaustion in apexalgo-iad cluster preventing ARC from scaling runner pods.

**Evidence:**
- 6 workflows stuck in "in_progress" state
- 2 runner pods stuck in Pending (FailedScheduling: Insufficient cpu, memory)
- Node at 111% CPU, multiple nodes at 80-97% memory
- ARC trying to scale from 6 to 8 runners but cluster lacks capacity

**Recommended Solutions:**
1. **Immediate:** Reduce maxRunners from 24 to 6 (match current capacity)
2. **Medium-term:** Add dedicated nodes with taints for GitHub Actions runners

See full analysis document for implementation details.

---

### Infrastructure Investigation (Human Required)

A human bead has been created for infrastructure team to investigate:

**Required Access:**
- RBAC permissions for `arc-systems`, `cluster-runner`, `cluster-runners` namespaces
- Access to ARC (Actions Runner Controller) configuration

**Investigation Tasks:**
1. Check ARC scaling configuration and idle timeout settings
2. Review runner pod resource limits and requests
3. Examine runner pod events and termination logs
4. Check for node-level issues (memory pressure, disk pressure, node restarts)
5. Review Kubernetes eviction policies and pod priority classes
6. Analyze runner pod lifecycle and terminationGracePeriodSeconds

**Potential Fixes:**
- Increase runner idle timeout in ARC configuration
- Adjust runner pod resource limits/requests
- Configure pod disruption budgets to prevent aggressive evictions
- Set appropriate pod priority class to prevent preemption
- Investigate node stability issues

### Monitoring

Monitor workflow runs over the next 24-48 hours:
- Track success rate of self-hosted vs fallback
- Identify patterns in failure timing
- Collect additional error logs if failures continue

## Related Files

- Workflow: `.github/workflows/deploy-pages.yml`
- Investigation: `docs/ci-runner-shutdown-investigation.md` (this file)
- Bead: bd-31b (CI: Self-hosted runners receiving shutdown signals mid-build)

## References

- GitHub Actions Exit Code 130: https://docs.github.com/en/actions/learn-github-actions/understanding-github-actions#exit-codes
- Exit code 130 = SIGTERM (128 + 2 where 2 is SIGINT/SIGTERM signal number)
- Runner shutdown behavior: https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners
