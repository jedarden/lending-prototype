# OG Image Generation

## Current Status

The Open Graph image is provided as:
- **SVG**: `public/og-image.svg` - Vector format, scalable
- **HTML**: `public/og-image.html` - Browser-renderable version

## Creating PNG Version

To create the `og-image.png` file (1200x630px) for optimal social media compatibility:

### Option 1: Using Browser Screenshot
1. Open `public/og-image.html` in a browser
2. Set browser window to exactly 1200x630 pixels
3. Take a full-page screenshot
4. Save as `public/og-image.png`

### Option 2: Using Chrome DevTools
```bash
# From frontend directory
google-chrome --headless --screenshot=public/og-image.png --window-size=1200,630 public/og-image.html
```

### Option 3: Using ImageMagick (if installed)
```bash
convert -density 150 -background none public/og-image.svg public/og-image.png
```

### Option 4: Using Playwright (requires system libraries)
```bash
# Install system dependencies first
npx playwright install-deps chromium

# Then run the conversion script
node convert-og-image.mjs
```

### Option 5: Online Tools
1. Upload `og-image.svg` to [CloudConvert](https://cloudconvert.com/svg-to-png)
2. Set output dimensions to 1200x630
3. Download and save as `public/og-image.png`

## Fallback

The meta tags currently reference `og-image.png`. If the PNG is not available:
- Most social platforms support SVG
- Update `index.html` to reference `og-image.svg` instead

## Verification

Test your OG image at:
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
- [Twitter Card Validator](https://cards-dev.twitter.com/validator)
- [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/)
