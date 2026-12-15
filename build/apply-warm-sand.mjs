import { copyFile, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const root = process.cwd();
const cssSource = resolve(root, 'themes/warm-sand/mobile-overrides.css');
const cssTarget = resolve(root, 'src/css/tauritavern-warm-sand-mobile.css');
const indexPath = resolve(root, 'src/index.html');
const configPath = resolve(root, 'src-tauri/crates/tauritavern/tauri.conf.json');
const gradlePath = resolve(root, 'src-tauri/crates/tauritavern/gen/android/app/build.gradle.kts');
const stringsPath = resolve(root, 'src-tauri/crates/tauritavern/gen/android/app/src/main/res/values/strings.xml');

await mkdir(dirname(cssTarget), { recursive: true });
await copyFile(cssSource, cssTarget);

let html = await readFile(indexPath, 'utf8');
const marker = '<link rel="stylesheet" type="text/css" href="css/tauritavern-drawer-bar.css">';
const link = '<link rel="stylesheet" type="text/css" href="css/tauritavern-warm-sand-mobile.css">';
if (!html.includes(link)) {
  if (!html.includes(marker)) throw new Error('Expected TauriTavern drawer-bar stylesheet anchor was not found; refusing to patch an unknown frontend layout.');
  html = html.replace(marker, marker + '\n    ' + link);
  await writeFile(indexPath, html);
}

const config = JSON.parse(await readFile(configPath, 'utf8'));
if (config.identifier !== 'com.tauritavern.client') {
  throw new Error('Unexpected upstream application identifier: ' + config.identifier);
}
// Keep Tauri's package namespace aligned with its generated Kotlin source tree.
// The Android applicationId alone is changed so the personalized build installs separately.
config.productName = '暖砂酒馆';
await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');

let gradle = await readFile(gradlePath, 'utf8');
const appId = 'applicationId = "com.tauritavern.client"';
if (gradle.includes(appId)) {
  gradle = gradle.replace(appId, 'applicationId = "com.tauritavern.warmsand"');
  await writeFile(gradlePath, gradle);
} else if (!gradle.includes('applicationId = "com.tauritavern.warmsand"')) {
  throw new Error('Expected Android applicationId anchor was not found; refusing to patch an unknown Gradle configuration.');
}

let strings = await readFile(stringsPath, 'utf8');
strings = strings.replace('<string name="app_name">TauriTavern</string>', '<string name="app_name">暖砂酒馆</string>');
strings = strings.replace('<string name="main_activity_title">TauriTavern</string>', '<string name="main_activity_title">暖砂酒馆</string>');
await writeFile(stringsPath, strings);

console.log('Warm Sand mobile overlay applied.');
console.log('Android applicationId: com.tauritavern.warmsand (separate install; upstream app data remains untouched).');
