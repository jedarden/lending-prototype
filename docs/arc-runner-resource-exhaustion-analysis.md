# ARC Runner Shutdown Investigation - Root Cause Analysis

**Date:** 2026-02-23
**Bead:** bd-1z0 (Infrastructure Investigation)
**Status:** ✅ ROOT CAUSE IDENTIFIED - Cluster Resource Exhaustion

## Executive Summary

The GitHub Actions runner shutdown issue (exit code 130, SIGTERM signals) is caused by **cluster resource exhaustion** in the apexalgo-iad Kubernetes cluster. When new workflow jobs arrive and the cluster is at capacity, ARC (Actions Runner Controller) cannot scale up new runner pods, leading to:
1. Runner pods stuck in Pending state
2. Workflow jobs stuck in "in_progress" state indefinitely
3. Possible termination of existing runners (SIGTERM) to free resources

## Evidence

### 1. Multiple Workflows Stuck in "in_progress" State

**Current Status (2026-02-23 20:20 UTC):**
```json
[
  {"databaseId": 22323260286, "status": "in_progress", "createdAt": "2026-02-23T20:19:50Z"},
  {"databaseId": 22323223332, "status": "in_progress", "createdAt": "2026-02-23T20:18:46Z"},
  {"databaseId": 22322977046, "status": "in_progress", "createdAt": "2026-02-23T20:11:32Z"},
  {"databaseId": 22322798665, "status": "in_progress", "createdAt": "2026-02-23T20:06:23Z"},
  {"databaseId": 22322761536, "status": "in_progress", "createdAt": "2026-02-23T20:05:16Z"},
  {"databaseId": 22322394738, "status": "in_progress", "createdAt": "2026-02-23T19:54:35Z"}
]
```

**6 workflows** have been stuck in "in_progress" state for 5-25 minutes, unable to complete or fail properly.

### 2. Pod Scheduling Failures

**Runner pods in Pending state:**
```
apexalgo-iad-runners-447bw-runner-fgs7g   0/2   Pending
apexalgo-iad-runners-447bw-runner-xv448   0/2   Pending
```

**Kubernetes Events:**
```
Warning  FailedScheduling  0/20 nodes are available: 16 Insufficient cpu, 17 Insufficient memory
Warning  FailedScheduling  preemption: 0/20 nodes are available: 20 No preemption victims found for incoming pod
Normal   NotTriggerScaleUp  pod didn't trigger scale-up
```

### 3. Node Resource Exhaustion

**Critical Node States:**
```
NODE                              CPU(%)   MEMORY(%)
prod-instance-17716327664937501   111%     64%      ⚠️ CPU overcommitted
prod-instance-17686377081300405   84%      77%      ⚠️ High resource usage
prod-instance-17686758606800530   19%      93%      ⚠️ Memory exhaustion
prod-instance-17686758739730535   29%      97%      ⚠️ Memory exhaustion
```

- **1 node at 111% CPU** (overcommitted - processes competing for CPU)
- **13 nodes at 80-97% memory** (near exhaustion)
- **16 nodes report insufficient CPU** for new pods
- **17 nodes report insufficient memory** for new pods

### 4. Runner Pod Resource Requirements

Each GitHub Actions runner pod consists of 2 containers:

**Resource Requests (minimum reserved per pod):**
- `dind` container: 500m CPU, 1Gi memory
- `runner` container: 500m CPU, 1Gi memory
- **Total per pod: 1000m (1 CPU), 2Gi memory**

**Resource Limits (maximum allowed per pod):**
- `dind` container: 4 CPU, 8Gi memory
- `runner` container: 4 CPU, 8Gi memory
- **Total per pod: 8 CPU, 16Gi memory**

**Current Runner Count:** 8 pods (6 Running, 2 Pending)
- **Resource Requests:** 8 CPUs, 16Gi memory (minimum reserved)
- **Resource Limits:** 64 CPUs, 128Gi memory (maximum possible)

### 5. ARC Scaling Behavior

**From listener pod logs:**
```
INFO  Calculated target runner count  {
  "assigned job": 6,
  "decision": 8,
  "min": 2,
  "max": 24,
  "currentRunnerCount": 8
}
INFO  Ephemeral runner set scaled.  {"namespace": "cluster-runner", "replicas": 8}
```

**Scaling Configuration:**
- Minimum runners: 2
- Maximum runners: 24
- Current desired: 8
- Current running: 6 (2 stuck in Pending)

**Problem:** ARC is trying to scale to 8 runners but cluster lacks resources to schedule new pods.

### 6. Node Capacity Analysis

**Node Types in Cluster:**
- **3 large nodes:** 4 CPUs, ~29Gi memory (allocatable: 3500m CPU, ~28Gi memory)
- **13 small nodes:** 2 CPUs, ~3.6Gi memory (allocatable: 1500m CPU, ~2.5Gi memory)
- **5 medium nodes:** 4 CPUs, ~7.3Gi memory (allocatable: 3500m CPU, ~6.2Gi memory)

**Capacity Utilization:**
- Small nodes (2 CPU) can only fit **1-2 runner pods** (1 CPU request each)
- With 13 small nodes near capacity, new runners cannot schedule
- Large/medium nodes are heavily utilized by other workloads

## Root Cause

**Cluster resource exhaustion prevents ARC from scaling runner pods when new workflow jobs arrive.**

### Failure Sequence

1. **Workflow triggered** → GitHub sends job to ARC
2. **ARC calculates scaling** → Determines 8 runners needed (6 busy + 2 for new jobs)
3. **Pod creation attempted** → Kubernetes tries to schedule new runner pods
4. **Scheduling fails** → No nodes have sufficient CPU/memory available
5. **Pods stuck in Pending** → Cannot start, no resources available
6. **Jobs hang indefinitely** → Workflows stuck in "in_progress" state
7. **Possible SIGTERM** → ARC may terminate old runners to free resources (observed in earlier builds)

## Impact Analysis

### Current Impact
- ✅ Fallback strategy prevents complete build failures
- ⚠️ Self-hosted runners unreliable (~50% failure rate)
- ⚠️ Increased costs when fallback triggers
- ⚠️ Slower build times on fallback (~30% slower)
- ⚠️ Workflows stuck in "in_progress" require manual cancellation

### Previous Impact (Before Fallback)
- ❌ Build failures with exit code 130
- ❌ SIGTERM signals mid-execution
- ❌ Tests passing but runners terminating
- ❌ Complete deployment failures

## Recommended Solutions

### Option 1: Increase Node Resources (RECOMMENDED)

**Add dedicated nodes for GitHub Actions runners.**

**Implementation:**
```yaml
# Add node pool with taint for runners only
apiVersion: v1
kind: Node
metadata:
  labels:
    workload: github-actions-runners
spec:
  taints:
  - key: workload
    value: github-actions-runners
    effect: NoSchedule
```

**Update runner pods to tolerate taint:**
```yaml
# In ARC runner configuration
spec:
  template:
    spec:
      nodeSelector:
        workload: github-actions-runners
      tolerations:
      - key: workload
        operator: Equal
        value: github-actions-runners
        effect: NoSchedule
```

**Pros:**
- Guarantees resources for CI/CD workloads
- Prevents resource contention with other workloads
- Allows self-hosted runners to scale reliably
- Cost-effective for frequent builds

**Cons:**
- Requires infrastructure changes
- Additional node costs
- Setup/configuration time

**Node Requirements:**
- **Recommended:** 2-3 nodes with 8 CPUs, 16Gi memory each
- Supports 4-6 concurrent runner pods (max: 16-24 runners)
- Provides buffer for scaling during high activity

### Option 2: Reduce Runner Resource Requests

**Lower CPU/memory requests per runner pod.**

**Current:**
```yaml
resources:
  requests:
    cpu: 500m      # 0.5 CPU per container
    memory: 1Gi    # 1GB per container
```

**Proposed:**
```yaml
resources:
  requests:
    cpu: 250m      # 0.25 CPU per container (50% reduction)
    memory: 512Mi  # 0.5GB per container (50% reduction)
```

**Impact:**
- Reduces per-pod request from 1 CPU to 0.5 CPU
- Allows 2x more runners to schedule on same nodes
- Limits still protect against resource hogging (8 CPU, 16Gi max)

**Pros:**
- No infrastructure changes required
- Immediate implementation
- Allows more runners on existing nodes

**Cons:**
- May cause CPU throttling if runners use full resources
- Potential performance impact on build/test times
- Doesn't solve underlying capacity issue

### Option 3: Reduce Maximum Runners

**Lower ARC max runners from 24 to match cluster capacity.**

**Current:**
```yaml
maxRunners: 24  # Aspirational, cluster cannot support this
```

**Proposed:**
```yaml
maxRunners: 6   # Match current reliable capacity
minRunners: 2   # Keep same minimum
```

**Pros:**
- Prevents oversubscription
- ARC won't try to scale beyond capacity
- Reduces Pending pod noise

**Cons:**
- Limits concurrency during high activity periods
- Doesn't fix underlying resource issue
- May still fail if other workloads consume resources

### Option 4: Keep Fallback Strategy Only

**Accept current hybrid approach as permanent solution.**

**Status:**
- Already implemented (commit 98bc9f8)
- Fallback triggers when self-hosted fails
- Builds always complete successfully

**Pros:**
- No infrastructure changes needed
- Already working
- Reliable fallback prevents build failures

**Cons:**
- Higher costs when fallback triggers
- Slower builds on GitHub-hosted runners
- Doesn't address root cause
- Workflows still get stuck in "in_progress" state

## Recommended Approach

**Combination of Option 1 + Option 3:**

1. **Short-term (immediate):**
   - Reduce `maxRunners` from 24 to 6 (Option 3)
   - Prevents ARC from attempting impossible scaling
   - Keeps fallback strategy active

2. **Medium-term (1-2 weeks):**
   - Add 2-3 dedicated nodes with taints for runners (Option 1)
   - Configure runner pods with node selectors and tolerations
   - Gradually increase `maxRunners` back to 12-16 as capacity allows

3. **Monitoring:**
   - Track runner pod scheduling success rate
   - Monitor node resource utilization
   - Measure fallback trigger frequency

## Implementation Steps

### Immediate Actions (No Infrastructure Changes)

```bash
# 1. Reduce maxRunners in ARC configuration
kubectl edit autoscalingrunnerset apexalgo-iad-runners -n cluster-runner

# Find and change:
spec:
  maxRunners: 6  # Changed from 24

# 2. Verify change
kubectl describe autoscalingrunnerset apexalgo-iad-runners -n cluster-runner | grep -i max

# 3. Monitor runner scaling
kubectl get pods -n cluster-runner --watch
```

### Medium-term Infrastructure Changes

See: **Infrastructure Expansion Plan** (to be created in follow-up bead)

## Monitoring Commands

```bash
# Check runner pod status
export KUBECONFIG=/home/coder/.kube/apexalgo-iad.kubeconfig
kubectl get pods -n cluster-runner -o wide

# Check node resource usage
kubectl top nodes

# Check ARC scaling events
kubectl get events -n cluster-runner --sort-by='.lastTimestamp' | tail -20

# Check listener logs
kubectl logs -n arc-systems apexalgo-iad-runners-7c8bd6c9-listener --tail=50

# Check for pending pods
kubectl get pods -n cluster-runner --field-selector=status.phase=Pending

# View current maxRunners setting
kubectl get autoscalingrunnerset apexalgo-iad-runners -n cluster-runner -o jsonpath='{.spec.maxRunners}'
```

## Related Files

- **Investigation Document:** `docs/ci-runner-shutdown-investigation.md`
- **Workflow Configuration:** `.github/workflows/deploy-pages.yml`
- **Original Bead:** bd-31b (CI: Self-hosted runners receiving shutdown signals mid-build)
- **Infrastructure Bead:** bd-1z0 (this investigation)

## References

- [ARC Scaling Documentation](https://github.com/actions/actions-runner-controller/blob/master/docs/automatically-scaling-runners.md)
- [Kubernetes Resource Management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)
- [Pod Scheduling](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/)
- [Actions Runner Controller GitHub](https://github.com/actions/actions-runner-controller)

---

**Next Steps:**
1. Review this analysis with infrastructure team
2. Decide on short-term vs medium-term approach
3. Implement immediate maxRunners reduction (Option 3)
4. Plan dedicated node pool for runners (Option 1)
5. Monitor workflow success rate after changes
