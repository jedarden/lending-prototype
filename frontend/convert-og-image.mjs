import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function convertSvgToPng() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Read the SVG file
  const svgContent = readFileSync(join(__dirname, 'public', 'og-image.svg'), 'utf-8');

  // Create an HTML page with the SVG
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { margin: 0; padding: 0; }
          svg { display: block; }
        </style>
      </head>
      <body>
        ${svgContent}
      </body>
    </html>
  `;

  // Set viewport to match OG image dimensions
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(html);

  // Take a screenshot
  await page.screenshot({
    path: join(__dirname, 'public', 'og-image.png'),
    type: 'png'
  });

  await browser.close();
  console.log('✅ og-image.png created successfully!');
}

convertSvgToPng().catch(console.error);
