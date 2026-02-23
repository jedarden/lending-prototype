# Manual Accessibility Testing Guide

This guide covers manual accessibility testing that cannot be automated and requires human evaluation for WCAG 2.1 Level AA compliance.

## Table of Contents

1. [Screen Reader Testing](#screen-reader-testing)
2. [High Contrast Mode Testing](#high-contrast-mode-testing)
3. [Keyboard Navigation Testing](#keyboard-navigation-testing)
4. [Zoom and Reflow Testing](#zoom-and-reflow-testing)
5. [Color Contrast Verification](#color-contrast-verification)
6. [Focus Management Testing](#focus-management-testing)

---

## Screen Reader Testing

### Required Tools

- **Windows**: NVDA (free) or JAWS (commercial)
- **macOS**: VoiceOver (built-in)
- **Linux**: Orca (built-in with GNOME)

### Test Cases

#### 1. Page Structure and Landmarks

**VoiceOver (macOS):**
```
1. Open Safari or Chrome
2. Enable VoiceOver: Cmd + F5
3. Navigate to the app
4. Press VO + U to open the rotor
5. Use arrow keys to navigate between landmarks
```

**Expected Results:**
- ✅ Main navigation should be announced as "navigation"
- ✅ Main content area should be announced as "main"
- ✅ Header should be announced as "banner"
- ✅ Footer should be announced as "contentinfo"

#### 2. Form Controls and Labels

**NVDA (Windows):**
```
1. Navigate to Cash Flow Projection page
2. Press Insert + F7 to open Elements List
3. Select "Form Fields"
4. Tab through each form field
```

**Expected Results:**
- ✅ All sliders should announce their label (e.g., "Purchase Price")
- ✅ All text inputs should announce their value
- ✅ Select dropdowns should announce selected option
- ✅ Error messages should be announced when input is invalid

#### 3. Interactive Elements

**Test all pages:**
```
1. Tab through navigation menu
2. Verify links announce their destination
3. Verify buttons announce their action
4. Verify tooltips are announced when focused
```

**Expected Results:**
- ✅ Navigation links: "Portfolio Analytics, link"
- ✅ Export button: "Export chart or data, button"
- ✅ Menu buttons: "Open menu, button"
- ✅ Info tooltips: "Show info, button" then content

#### 4. Dynamic Content Updates

**Test Chart Updates:**
```
1. Navigate to Cash Flow Projection
2. Change a slider value
3. Listen for chart update announcements
```

**Expected Results:**
- ✅ Screen reader should announce when chart data changes (via aria-live regions)
- ✅ Loading states should be announced

#### 5. Table and Data Structure

**Test Portfolio Analytics:**
```
1. Navigate to table elements using screen reader
2. Verify table headers are announced
3. Verify data cells are associated with headers
```

**Expected Results:**
- ✅ Tables should announce row and column headers
- ✅ Data cells should be associated with their headers
- ✅ "Row 1 of 10, Column 1 of 5: Vintage"

---

## High Contrast Mode Testing

### Windows High Contrast Mode

#### Enable High Contrast:
```
1. Press Left Alt + Left Shift + Print Screen
2. Or: Settings > Ease of Access > High Contrast
3. Choose a high contrast theme (e.g., "High Contrast Black")
```

#### Test Cases:

**1. Navigation and Buttons**
- ✅ All navigation links should be visible with clear borders
- ✅ Buttons should have visible borders and contrast
- ✅ Focus indicators should be clearly visible

**2. Form Controls**
- ✅ Input fields should have visible borders
- ✅ Sliders should have visible track and thumb
- ✅ Select dropdowns should have visible borders
- ✅ Disabled controls should be clearly distinguishable

**3. Charts and Visualizations**
- ✅ Chart elements should use patterns or textures (not just color)
- ✅ Chart legends should be readable
- ✅ Axis labels should have sufficient contrast

**4. Content Hierarchy**
- ✅ Headings should be distinguishable from body text
- ✅ Links should be underlined or otherwise distinguishable
- ✅ Current page in navigation should be clearly marked

### macOS High Contrast

#### Enable High Contrast:
```
1. System Preferences > Accessibility > Display
2. Check "Increase contrast"
3. Also test with "Invert colors"
```

#### Verify Same Test Cases:
- Test all interactive elements
- Verify color-independent information
- Check focus indicators

---

## Keyboard Navigation Testing

### Basic Navigation

**Test Tab Order:**
```
1. Navigate to each page
2. Press Tab repeatedly
3. Record focus order
4. Press Shift + Tab to go backwards
```

**Expected Tab Order:**
- Skip link (if present) → Navigation → Main content → Footer

**Test Cases:**

1. **Navigation Menu**
   - ✅ Tab reaches all navigation links
   - ✅ Enter key activates links
   - ✅ Arrow keys navigate between links (if applicable)

2. **Form Inputs (Cash Flow Page)**
   - ✅ Tab moves between all form fields in logical order
   - ✅ Range sliders respond to arrow keys
   - ✅ Text inputs accept keyboard input
   - ✅ Dropdowns open with Enter/Space, navigate with arrows

3. **Export Menu**
   - ✅ Tab reaches Export button
   - ✅ Enter/Space opens menu
   - ✅ Arrow keys navigate menu items
   - ✅ Enter activates menu item
   - ✅ Escape closes menu

4. **Modal Dialogs (if present)**
   - ✅ Focus moves to modal when opened
   - ✅ Tab stays trapped within modal
   - ✅ Escape closes modal
   - ✅ Focus returns to trigger element

### Advanced Keyboard Testing

**Shortcut Keys:**
- ✅ No keyboard shortcuts conflict with browser/OS shortcuts
- ✅ All functionality available without mouse

---

## Zoom and Reflow Testing

### Browser Zoom to 200%

**Chrome/Edge:**
```
1. Press Ctrl/Cmd + + multiple times until 200%
2. Or: Menu > Zoom > 200%
```

**Firefox:**
```
1. Press Ctrl/Cmd + + to 200%
2. Or: Menu > Zoom > Zoom In
```

#### Test Cases:

1. **Portfolio Analytics Page**
   - ✅ All content remains visible
   - ✅ No horizontal scrolling on 1280px wide viewport
   - ✅ Charts resize appropriately
   - ✅ Text remains readable

2. **Cash Flow Projection Page**
   - ✅ Form inputs remain accessible
   - ✅ Sliders remain functional
   - ✅ No overlapping content
   - ✅ Buttons remain clickable

3. **Navigation**
   - ✅ Menu remains usable
   - ✅ Links remain clickable
   - ✅ No content cut off

### Text-Only Zoom

**Test with Browser Text Zoom:**
```
Firefox: View > Zoom > Zoom Text Only (check)
Then zoom to 200%
```

**Expected Results:**
- ✅ Text increases in size
- ✅ Layout adapts to larger text
- ✅ No overlapping text
- ✅ Line breaks occur naturally

### Mobile Reflow (320px width)

**Test Responsive Behavior:**
```
1. Open DevTools (F12)
2. Toggle device toolbar (Ctrl/Cmd + Shift + M)
3. Set viewport to 320px x 568px (iPhone SE)
```

**Expected Results:**
- ✅ No horizontal scrolling
- ✅ Content stacks vertically
- ✅ Navigation becomes hamburger menu
- ✅ All functionality remains accessible
- ✅ Touch targets are at least 44x44px

---

## Color Contrast Verification

### Manual Contrast Checking

**Use Browser DevTools:**
```
1. Right-click any text element
2. Inspect
3. Check computed styles for color and background-color
4. Use online contrast checker: https://webaim.org/resources/contrastchecker/
```

**WCAG 2.1 Level AA Requirements:**
- Normal text (< 18pt): 4.5:1 contrast ratio
- Large text (≥ 18pt or ≥ 14pt bold): 3:1 contrast ratio
- UI components and graphics: 3:1 contrast ratio

**Elements to Check:**

1. **Text Content**
   - ✅ Body text on white background
   - ✅ Headings on white background
   - ✅ Link text (both unvisited and visited)
   - ✅ Button text

2. **Form Inputs**
   - ✅ Input text vs. input background
   - ✅ Input borders vs. page background
   - ✅ Placeholder text (should be 4.5:1 minimum)
   - ✅ Error messages (red text)

3. **Charts**
   - ✅ Chart data series colors
   - ✅ Axis labels
   - ✅ Legend text
   - ✅ Tooltips

4. **Status Indicators**
   - ✅ Success messages (green)
   - ✅ Warning messages (yellow/orange)
   - ✅ Error messages (red)
   - ✅ Info messages (blue)

---

## Focus Management Testing

### Visible Focus Indicators

**Test Focus Visibility:**
```
1. Press Tab to move focus
2. Observe focus indicator on each element
3. Take screenshots if needed
```

**Expected Results:**
- ✅ Focus indicator is clearly visible (not just color)
- ✅ Focus indicator has 3:1 contrast ratio with adjacent colors
- ✅ Focus indicator is not hidden by CSS (outline: none without alternative)
- ✅ Custom focus styles are sufficient (rings, borders, backgrounds)

**Elements to Check:**
- Links in navigation
- Form inputs (text, range, select)
- Buttons
- Dropdown menus
- Modal close buttons

### Focus Order

**Test Logical Flow:**
```
1. Tab through entire page
2. Verify order matches visual layout
3. Check that focus doesn't jump unexpectedly
```

**Expected Results:**
- ✅ Top to bottom, left to right (for LTR languages)
- ✅ Grouped elements are navigated together
- ✅ Skip links allow bypassing repetitive content

### Focus Trap (Modals)

**Test Modal Focus:**
```
1. Open any modal dialog
2. Tab through all focusable elements
3. Verify focus stays within modal
4. Close modal and verify focus returns
```

**Expected Results:**
- ✅ Focus moves to modal when opened
- ✅ Tab cycles through modal elements only
- ✅ Shift+Tab also stays within modal
- ✅ Escape closes modal
- ✅ Focus returns to trigger button

---

## Testing Checklist

### Per Page Testing

Use this checklist for each page:

- [ ] Screen reader announces page structure
- [ ] All interactive elements have labels
- [ ] Keyboard navigation works completely
- [ ] Tab order is logical
- [ ] Focus indicators are visible
- [ ] Works at 200% zoom
- [ ] No horizontal scroll at 320px width
- [ ] High contrast mode is usable
- [ ] Color contrast meets WCAG AA
- [ ] Form validation announces errors
- [ ] Dynamic updates are announced
- [ ] Tables/charts are accessible

---

## Reporting Issues

When you find an accessibility issue, document:

1. **Issue Description**: Clear description of the problem
2. **WCAG Criterion**: Which guideline is violated (e.g., 2.4.7 Focus Visible)
3. **Severity**: Critical, High, Medium, Low
4. **Steps to Reproduce**: Exact steps to see the issue
5. **Expected Behavior**: What should happen
6. **Actual Behavior**: What actually happens
7. **Screenshots**: Visual evidence of the issue
8. **Assistive Technology**: Screen reader, browser, OS version

---

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [WebAIM Screen Reader Testing](https://webaim.org/articles/screenreader_testing/)
- [Color Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [NVDA Screen Reader](https://www.nvaccess.org/)
- [axe DevTools Browser Extension](https://www.deque.com/axe/devtools/)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)

---

## Automated Testing

For automated accessibility testing, run:

```bash
# Unit tests with jest-axe
npm test -- accessibility-comprehensive.test.tsx

# E2E tests with Playwright
npm run test:e2e -- accessibility-keyboard.spec.ts
npm run test:e2e -- accessibility-zoom.spec.ts
```

---

Last Updated: 2026-02-23
