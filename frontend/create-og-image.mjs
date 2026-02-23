import sharp from 'sharp';
import { readFileSync } from 'fs';
import { join } from 'path';

async function createOgImage() {
  try {
    const svgBuffer = readFileSync(join(process.cwd(), 'public', 'og-image.svg'));

    await sharp(svgBuffer)
      .resize(1200, 630)
      .png()
      .toFile(join(process.cwd(), 'public', 'og-image.png'));

    console.log('✅ og-image.png created successfully!');
  } catch (error) {
    console.error('❌ Error creating PNG:', error.message);
    process.exit(1);
  }
}

createOgImage();
