#!/bin/bash

# ============================================================================
# Post-Deploy Verification Script for lending-prototype.pages.dev
# ============================================================================
#
# Usage: ./scripts/verify-deployment.sh
#
# This script performs automated checks after Cloudflare Pages deployment.
# Manual browser testing is still required for interactive features.
#
# Exit codes:
#   0 - All automated checks passed
#   1 - One or more checks failed
# ============================================================================

set -e

SITE_URL="https://lending-prototype.pages.dev"
BOLD='\033[1m'
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo ""
echo -e "${BOLD}========================================${NC}"
echo -e "${BOLD}Post-Deploy Verification${NC}"
echo -e "${BOLD}========================================${NC}"
echo ""
echo "Site: $SITE_URL"
echo "Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo ""

FAILED_CHECKS=0

# Function to check HTTP endpoint
check_endpoint() {
    local path=$1
    local description=$2

    echo -n "Checking $description... "

    http_code=$(curl -sS -L -w "%{http_code}" -o /dev/null "$SITE_URL$path" 2>&1)

    if [ "$http_code" = "200" ]; then
        echo -e "${GREEN}✓ PASS${NC} (HTTP $http_code)"
        return 0
    else
        echo -e "${RED}✗ FAIL${NC} (HTTP $http_code)"
        FAILED_CHECKS=$((FAILED_CHECKS + 1))
        return 1
    fi
}

# Function to check asset exists
check_asset() {
    local asset_pattern=$1
    local description=$2

    echo -n "Checking $description... "

    # Fetch homepage to extract asset filenames
    html=$(curl -sS -L "$SITE_URL")

    if echo "$html" | grep -q "$asset_pattern"; then
        echo -e "${GREEN}✓ PASS${NC}"
        return 0
    else
        echo -e "${RED}✗ FAIL${NC} (pattern not found: $asset_pattern)"
        FAILED_CHECKS=$((FAILED_CHECKS + 1))
        return 1
    fi
}

echo -e "${BOLD}=== HTTP Endpoint Checks ===${NC}"
echo ""

check_endpoint "/" "Homepage"
check_endpoint "/analytics" "Analytics page"
check_endpoint "/cashflow" "Cash Flow page"
check_endpoint "/scenarios" "Scenarios page"

echo ""
echo -e "${BOLD}=== Asset Checks ===${NC}"
echo ""

check_asset "index-.*\.js" "Main JavaScript bundle"
check_asset "react-vendor-.*\.js" "React vendor bundle"
check_asset "analytics-vendor-.*\.js" "Analytics vendor bundle"
check_asset "index-.*\.css" "Stylesheet"
check_asset "manifest.webmanifest" "PWA manifest"

echo ""
echo -e "${BOLD}=== Content Checks ===${NC}"
echo ""

echo -n "Checking React root div... "
if curl -sS -L "$SITE_URL" | grep -q '<div id="root"></div>'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    FAILED_CHECKS=$((FAILED_CHECKS + 1))
fi

echo -n "Checking page title... "
if curl -sS -L "$SITE_URL" | grep -q '<title>Lending Portfolio Analysis Tool'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    FAILED_CHECKS=$((FAILED_CHECKS + 1))
fi

echo -n "Checking SEO meta tags... "
if curl -sS -L "$SITE_URL" | grep -q 'property="og:title"'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    FAILED_CHECKS=$((FAILED_CHECKS + 1))
fi

echo ""
echo -e "${BOLD}========================================${NC}"
echo -e "${BOLD}Summary${NC}"
echo -e "${BOLD}========================================${NC}"
echo ""

if [ $FAILED_CHECKS -eq 0 ]; then
    echo -e "${GREEN}✓ All automated checks passed!${NC}"
    echo ""
    echo -e "${YELLOW}⚠ Manual verification still required:${NC}"
    echo "  • Navigation functionality"
    echo "  • Chart rendering"
    echo "  • Slider interactivity"
    echo "  • Scenario management UI"
    echo "  • Mobile responsive layout"
    echo ""
    echo "See POST_DEPLOY_VERIFICATION.md for manual checklist."
    echo ""
    exit 0
else
    echo -e "${RED}✗ $FAILED_CHECKS check(s) failed${NC}"
    echo ""
    echo "Review the errors above and check deployment logs:"
    echo "  gh run list --limit 1"
    echo "  gh run view --log"
    echo ""
    exit 1
fi
