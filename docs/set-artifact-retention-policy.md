# Setting GitHub Actions Artifact Retention Policy

## Overview
After the aggressive cleanup (4,572 artifacts deleted), we need to prevent future accumulation by setting a 3-day retention policy for all repositories.

## Retention Policy Options

### Option 1: Organization-Level Settings (Recommended for Org Repos)

**For repositories under organizations (agenticsorg, jedarden-org, ardenone):**

1. Go to Organization Settings
2. Navigate to: Settings → Actions → General
3. Scroll to "Artifact and log retention"
4. Set to **3 days**
5. Save changes

**Organizations to configure:**
- `agenticsorg` - 24 repositories
- `jedarden-org` - 2 repositories
- `ardenone` - 16 repositories

**Direct links:**
- https://github.com/organizations/agenticsorg/settings/actions
- https://github.com/organizations/jedarden-org/settings/actions
- https://github.com/organizations/ardenone/settings/actions

### Option 2: Repository-Level Settings (For Personal Repos)

**For personal repositories (jedarden/*, individual forks):**

Individual repo settings cannot be automated via API. Each repository owner must:

1. Go to repository Settings
2. Navigate to: Actions → General
3. Scroll to "Artifact and log retention"
4. Set to **3 days**
5. Save changes

**Affected users:**
- `jedarden` - Personal repositories (~50 repos)
- Forked neural-trader repos (~40 forks from various users)

### Option 3: Workflow-Level Configuration (Automated)

Add retention configuration directly in workflow files:

```yaml
# .github/workflows/your-workflow.yml
name: Your Workflow

on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build
        run: npm run build

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: build-output
          path: dist/
          retention-days: 3  # ✅ Set retention to 3 days
```

**Advantages:**
- ✅ Can be automated via script
- ✅ Version controlled
- ✅ Per-workflow granularity

**Disadvantages:**
- ❌ Requires modifying all workflow files
- ❌ Doesn't apply to existing artifacts

## Recommended Implementation Strategy

### Phase 1: Organization-Level (Immediate - Manual)
Set 3-day retention for all organization repositories:
- [ ] agenticsorg organization (24 repos)
- [ ] ardenone organization (16 repos)
- [ ] jedarden-org organization (2 repos)

**Impact:** Covers 42 repositories immediately

### Phase 2: Personal Repositories (Manual - Owner Action Required)
Repository owners should set 3-day retention for personal repos:
- [ ] jedarden personal repos (~50 repos)
- [ ] Fork owners set retention for their forks

**Impact:** Covers remaining 89+ repositories

### Phase 3: Workflow Automation (Optional - Long-term)
Create PR automation to update workflow files:

```bash
#!/bin/bash
# Script to update workflow files with retention-days: 3

for repo in $(gh api /user/repos --paginate | jq -r '.[].full_name'); do
  echo "Processing $repo..."

  # Clone repo
  gh repo clone "$repo" temp-repo
  cd temp-repo

  # Find and update workflow files
  find .github/workflows -name "*.yml" -o -name "*.yaml" | while read workflow; do
    # Add retention-days: 3 to upload-artifact actions
    # (This is a simplified example - actual implementation needs more robust YAML parsing)
    if grep -q "actions/upload-artifact" "$workflow"; then
      echo "  Updating $workflow..."
      # Use yq or similar YAML tool to modify properly
    fi
  done

  cd ..
  rm -rf temp-repo
done
```

**Note:** This approach is complex and should only be used if organization-level settings aren't available.

## Verification

After setting retention policies, verify with:

```bash
# Check artifacts in a sample repository
gh api repos/ardenone/lending-prototype/actions/artifacts | jq '.artifacts[] | {name, created_at, expires_at}'

# The difference between created_at and expires_at should be ≤3 days
```

## Impact Analysis

### Before Cleanup
- Total artifacts: 10,000+ (estimated)
- Storage: 3+ TB
- Retention: Default (90 days)

### After Cleanup + Retention Policy
- Artifacts deleted: 4,572 (Phase 1)
- Estimated remaining: 5,610+ (to be deleted in Phase 2)
- New retention: 3 days
- Expected steady-state: <100 MB (assuming normal CI/CD activity)

### Storage Savings Projection

With 3-day retention:
- **Old model:** 90 days × 50 MB/day = 4.5 GB per repo
- **New model:** 3 days × 50 MB/day = 150 MB per repo
- **Savings:** 97% reduction in artifact storage

Across 133 repositories:
- **Old:** 598 GB account-wide
- **New:** ~20 GB account-wide
- **Savings:** ~578 GB (97% reduction)

## Action Items

### Immediate (Human Required)
1. **Set organization retention policies** (3 orgs)
   - agenticsorg: https://github.com/organizations/agenticsorg/settings/actions
   - ardenone: https://github.com/organizations/ardenone/settings/actions
   - jedarden-org: https://github.com/organizations/jedarden-org/settings/actions

2. **Notify fork owners** to set retention policies on their forks

### Follow-up
3. **Monitor artifact usage** weekly for first month
4. **Verify retention policies** are being respected
5. **Document exceptions** (if any repos need longer retention)

## Exception Handling

If specific repositories require longer retention (e.g., release artifacts):
1. Identify repositories with legitimate long-term storage needs
2. Keep default 90-day retention for those repos
3. Consider migrating large artifacts to external storage (S3/GCS)

## Summary

| Approach | Repos Covered | Effort | Impact |
|----------|---------------|--------|--------|
| Organization Settings | 42 | 5 minutes | Immediate, automatic |
| Personal Repo Settings | 89+ | 30-60 min | Immediate, manual |
| Workflow Updates | All | Hours | Long-term, version controlled |

**Recommended:** Start with organization-level settings for immediate impact, then notify personal repo owners to update their settings.
