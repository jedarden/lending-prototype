# Post-Deploy Verification Checklist

**Purpose:** Verify lending-prototype.pages.dev functionality after each Cloudflare Pages deployment.

**Note:** This manual verification replaces E2E tests in CI until bead bd-2x0 (Playwright E2E tests) is fixed.

---

## Automated Verification (via curl/script)

### Quick Check Script

Run this command to verify basic site availability:

```bash
./scripts/verify-deployment.sh
```

Or manually:

```bash
# Check homepage loads (HTTP 200)
curl -sS -L -w "Homepage: HTTP %{http_code}\n" -o /dev/null https://lending-prototype.pages.dev

# Check scenarios page loads (HTTP 200)
curl -sS -L -w "Scenarios: HTTP %{http_code}\n" -o /dev/null https://lending-prototype.pages.dev/scenarios

# Check cashflow page loads (HTTP 200)
curl -sS -L -w "Cashflow: HTTP %{http_code}\n" -o /dev/null https://lending-prototype.pages.dev/cashflow

# Verify JavaScript bundle exists
curl -sS -I https://lending-prototype.pages.dev/assets/index-D_WNfoTJ.js | grep -E "^HTTP|^Content-Type"
```

Expected output:
```
Homepage: HTTP 200
Scenarios: HTTP 200
Cashflow: HTTP 200
HTTP/2 200
content-type: application/javascript
```

---

## Manual Verification (Human Required)

**Since React renders client-side, the following require manual browser testing:**

### ✅ Verification Items

1. **Homepage Loads**
   - [ ] Visit https://lending-prototype.pages.dev
   - [ ] Page loads without errors (check browser console)
   - [ ] No white screen or React error boundaries shown

2. **Navigation Works**
   - [ ] Sidebar contains "Portfolio Analytics", "Cash Flow Projection", "Scenario Analysis"
   - [ ] Click each navigation item - page content changes
   - [ ] Browser URL updates correctly (/analytics, /cashflow, /scenarios)
   - [ ] Mobile: hamburger menu opens/closes sidebar

3. **Charts Render**
   - [ ] **Portfolio Analytics page:** Donut chart, vintage performance, cumulative curves visible
   - [ ] **Cash Flow Projection page:** Cash flow stacked area chart visible
   - [ ] **Scenario Analysis page:** IRR bar chart, cumulative cash flow, sensitivity heatmap visible
   - [ ] Charts display data (not empty/loading indefinitely)
   - [ ] Legend items can be clicked to toggle series visibility

4. **Sliders Function**
   - [ ] **Cash Flow Projection page:** Sliders for UPB, WAC, WAM, Price, CDR, CPR, Loss Severity
   - [ ] Move slider - value updates in real-time
   - [ ] Click text input - can type value directly
   - [ ] Charts update when slider values change

5. **Scenarios Page Loads**
   - [ ] Visit https://lending-prototype.pages.dev/scenarios
   - [ ] Scenario manager component visible
   - [ ] Can create/edit/delete scenarios
   - [ ] Sensitivity heatmap renders
   - [ ] Parameter sliders functional (UPB, WAC, WAM, Price, Target IRR)

---

## Latest Verification Results

**Date:** 2026-02-23T21:05:28Z
**Deployment:** fix(bd-1r4): Remove unused Legend import from RollRateMatrix
**Workflow Run:** 22324795349 (success)
**Verified By:** claude-code-sonnet-bravo (automated)

### Automated Checks ✅

| Check | Status | Details |
|-------|--------|---------|
| Homepage HTTP | ✅ PASS | HTTP 200, 5088 bytes, 49.8s load time |
| Scenarios Page HTTP | ✅ PASS | HTTP 200 (React SPA routing) |
| HTML Structure | ✅ PASS | Valid HTML with React root div |
| JavaScript Bundles | ✅ PASS | index-D_WNfoTJ.js, react-vendor-CVNh5JQ6.js, analytics-vendor-DFDLwspp.js |
| CSS Stylesheets | ✅ PASS | index-Dv4Jxu1x.css |
| PWA Manifest | ✅ PASS | manifest.webmanifest present |
| Meta Tags | ✅ PASS | SEO, Open Graph, Twitter Card tags present |

### Manual Checks ⚠️

**Status:** NOT VERIFIED (requires human browser testing)

The following require manual verification in a browser:
- Navigation functionality (sidebar links, routing)
- Chart rendering (Recharts components)
- Slider interactivity (SliderTextInput components)
- Scenario management UI
- Mobile responsive layout

---

## Troubleshooting

### Site Returns 200 but Shows White Screen

**Cause:** JavaScript error preventing React from rendering

**Fix:**
1. Open browser console (F12)
2. Look for red error messages
3. Check for missing assets (404s in Network tab)
4. Verify build artifacts match expected filenames

### Charts Not Rendering

**Cause:** Recharts bundle not loading or data fetch failed

**Fix:**
1. Check Network tab for failed asset requests
2. Verify analytics-vendor bundle loads
3. Check Console for data loading errors
4. Confirm data files exist in deployment

### Sliders Not Interactive

**Cause:** Event handlers not attached or React hydration issue

**Fix:**
1. Check Console for React errors
2. Verify JavaScript bundle loaded completely
3. Test in incognito mode (rule out cache issues)

---

## Related Documentation

- **CI/CD Workflow:** `.github/workflows/deploy.yml`
- **Bead Tracker:** `bd-kj6` (Post-deploy verification)
- **E2E Tests (blocked):** `bd-2x0` (Playwright tests need fixing)
- **Codebase Structure:** `frontend/src/` (React app source)

---

## Future Improvements

When bead bd-2x0 is completed:
- Replace this manual checklist with automated Playwright E2E tests
- Run tests in GitHub Actions after deployment
- Fail workflow if E2E tests fail
- Add visual regression testing (Percy/Chromatic)
