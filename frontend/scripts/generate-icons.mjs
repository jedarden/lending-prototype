#!/usr/bin/env node
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const publicDir = join(__dirname, '../public');
const sourceImage = join(publicDir, 'og-image.png');

// PWA icon sizes
const sizes = [
  { size: 192, name: 'pwa-192x192.png', purpose: 'any' },
  { size: 512, name: 'pwa-512x512.png', purpose: 'any' },
  { size: 192, name: 'pwa-maskable-192x192.png', purpose: 'maskable' },
  { size: 512, name: 'pwa-maskable-512x512.png', purpose: 'maskable' },
  { size: 180, name: 'apple-touch-icon.png', purpose: 'apple' },
];

async function generateIcons() {
  try {
    console.log('Generating PWA icons...');

    for (const { size, name, purpose } of sizes) {
      const outputPath = join(publicDir, name);

      if (purpose === 'maskable') {
        // For maskable icons, add padding (safe zone)
        await sharp(sourceImage)
          .resize(size, size, {
            fit: 'contain',
            background: { r: 30, g: 58, b: 138, alpha: 1 } // #1e3a8a theme color
          })
          .png()
          .toFile(outputPath);
        console.log(`✓ Generated ${name} (${size}x${size}, maskable)`);
      } else {
        // Regular icons
        await sharp(sourceImage)
          .resize(size, size, {
            fit: 'cover',
          })
          .png()
          .toFile(outputPath);
        console.log(`✓ Generated ${name} (${size}x${size})`);
      }
    }

    // Generate favicon.ico (32x32)
    await sharp(sourceImage)
      .resize(32, 32, { fit: 'cover' })
      .png()
      .toFile(join(publicDir, 'favicon.png'));
    console.log('✓ Generated favicon.png (32x32)');

    console.log('✅ All icons generated successfully!');
  } catch (error) {
    console.error('❌ Error generating icons:', error);
    process.exit(1);
  }
}

generateIcons();
