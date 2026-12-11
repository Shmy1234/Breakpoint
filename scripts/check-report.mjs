import { mkdir, readFile, writeFile } from 'node:fs/promises';

const reportPath = process.argv[2] || 'demo/index.html';
const html = await readFile(reportPath, 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('Report has no interactive script');
new Function(script);
if (/ZgotmplZ|__STYLES__|__SCRIPT__/.test(html)) throw new Error('Report has unresolved template content');

for (const [tag, filename] of [['style', 'styles'], ['script', 'interactions']]) {
  const source = (await readFile('internal/report/' + filename + '.go', 'utf8')).split('`')[1];
  const inline = html.split('<' + tag + '>')[1]?.split('</' + tag + '>')[0];
  const normalize = value => value?.trim().replace(/\r\n/g, '\n');
  if (normalize(source) !== normalize(inline)) throw new Error('Report ' + tag + ' differs from its source; regenerate ' + reportPath);
}

const luminance = hex => {
  const normalized = hex.length === 4 ? '#' + Array.from(hex.slice(1), digit => digit + digit).join('') : hex;
  const channels = normalized.replace('#', '').match(/../g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

const contrast = (first, second) => {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

const themes = [
  ['dark', /:root\{([^}]+)\}/],
  ['light', /:root\[data-theme="light"\]\{([^}]+)\}/],
];
const printTheme = html.match(/@media print\{:root,:root\[data-theme="light"\]\{([^}]+)\}/)?.[1];
const pairs = [
  ['text', 'panel', 4.5],
  ['muted', 'panel', 4.5],
  ['text', 'bg', 4.5],
  ['muted', 'bg', 4.5],
  ['accent', 'bg', 4.5],
  ['accent-ink', 'accent', 4.5],
  ['danger', 'danger-bg', 4.5],
  ['success', 'success-bg', 4.5],
  ['control', 'bg', 3],
  ['control', 'raised', 3],
];

const results = themes.flatMap(([theme, pattern]) => {
  const block = html.match(pattern)?.[1];
  if (!block) throw new Error('Missing theme: ' + theme);
  const colors = Object.fromEntries(Array.from(block.matchAll(/--([\w-]+):(#[\da-fA-F]{6}|#[\da-fA-F]{3})(?:;|$)/g), match => [match[1], match[2]]));
  return pairs.map(([foreground, background, minimum]) => {
    if (!colors[foreground] || !colors[background]) throw new Error('Missing declared color: ' + foreground + '/' + background);
    const ratio = contrast(colors[foreground], colors[background]);
    return { theme, foreground, background, ratio, minimum, passes: ratio >= minimum };
  });
});

if (!printTheme) throw new Error('Report has no print color scheme');
const printColors = Object.fromEntries(Array.from(printTheme.matchAll(/--([\w-]+):(#[\da-fA-F]{6}|#[\da-fA-F]{3})(?:;|$)/g), match => [match[1], match[2]]));
for (const [foreground, background, minimum] of pairs.filter(([foreground]) => !['accent-ink', 'control'].includes(foreground))) {
  const ratio = contrast(printColors[foreground], printColors[background]);
  results.push({ theme: 'print', foreground, background, ratio, minimum, passes: ratio >= minimum });
}

const evidence = {
  kind: 'modeled',
  report: reportPath,
  scope: 'Contrast ratios calculated from declared theme colors; script syntax checked. Browser layout and WCAG conformance are unverified.',
  scriptSyntax: 'pass',
  sourceParity: 'pass',
  colors: results,
};
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/report-check.json', JSON.stringify(evidence, null, 2) + '\n');
const failed = results.filter(result => !result.passes);
if (failed.length) throw new Error('Declared contrast check failed: ' + JSON.stringify(failed));
console.log('Static report check passed: ' + reportPath + '; script syntax, source parity and ' + results.length + ' declared color pairs. Browser accessibility remains unverified.');
