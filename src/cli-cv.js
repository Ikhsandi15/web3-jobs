import fs from 'node:fs';
import path from 'node:path';
import { loadProfile, OUTPUT_DIR } from './store.js';
import { generateTailoredCvHtml, listCvAngles } from './cv-generator.js';

const profile = loadProfile();
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

for (const angle of listCvAngles()) {
  const html = generateTailoredCvHtml(profile, { angle: angle.id });
  const filename = angle.id === 'admin_ops'
    ? 'CV_Ikhsandi_Web3_Admin.html'
    : `CV_Ikhsandi_Web3_${angle.id}.html`;
  const target = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(target, html, 'utf8');
  console.log(`Generated: ${target}`);
}
