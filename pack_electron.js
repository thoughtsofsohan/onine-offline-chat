// Direct ASAR Packaging Script for ZeroCloud Chat
// Packs dist/, electron/, and package.json directly into dist-electron/win-unpacked/resources/app.asar

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = process.cwd();
const STAGING = path.join(ROOT, '.staging_asar');
const OUTPUT_ASAR = path.join(ROOT, 'dist-electron', 'win-unpacked', 'resources', 'app.asar');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function pack() {
  console.log('1. Cleaning staging directory...');
  if (fs.existsSync(STAGING)) {
    fs.rmSync(STAGING, { recursive: true, force: true });
  }
  fs.mkdirSync(STAGING, { recursive: true });

  console.log('2. Copying dist/ and electron/ into staging...');
  copyDir(path.join(ROOT, 'dist'), path.join(STAGING, 'dist'));
  copyDir(path.join(ROOT, 'electron'), path.join(STAGING, 'electron'));
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(STAGING, 'package.json'));

  console.log('3. Packaging app.asar with npx asar...');
  const asarDir = path.dirname(OUTPUT_ASAR);
  fs.mkdirSync(asarDir, { recursive: true });

  // Kill running exe if locked
  try {
    execSync('taskkill /f /im "ZeroCloud Chat.exe" /t', { stdio: 'ignore' });
  } catch {}

  execSync(`npx asar pack "${STAGING}" "${OUTPUT_ASAR}"`, { stdio: 'inherit' });

  console.log('4. Cleaning up staging...');
  fs.rmSync(STAGING, { recursive: true, force: true });

  console.log('✅ Successfully updated ZeroCloud Chat executable package (app.asar)!');
}

pack().catch(console.error);
