import { mkdir, readFile, writeFile } from 'node:fs/promises';

const reportPath = process.argv[2] || 'demo/index.html';
const html = await readFile(reportPath, 'utf8');
const graph = html.match(/<svg role="img"[\s\S]*?<\/svg>/)?.[0];
const palette = html.match(/:root\{[^}]+\}/)?.[0];
if (!graph || !palette) throw new Error('Report has no dependency graph or theme');

const styles = palette + `
g rect{fill:var(--raised);stroke:var(--line)}
line,marker path{stroke:var(--muted);stroke-width:1.5}
text{fill:var(--text);font-family:var(--mono);font-size:13px}
.edge-label{font-size:11px;fill:var(--muted);paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round}
`;
const image = graph.replace(/<svg[^>]+>/, opening => opening.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ') + '<style>' + styles + '</style><rect width="100%" height="100%" fill="var(--bg)"/>')
  .replace('Checkout service dependency graph</title>', 'Simulated checkout service dependency graph</title>')
  .replace(' The same dependencies are listed in the table below.', ' All call counts are simulated.');

await mkdir('docs/images', { recursive: true });
await writeFile('docs/images/dependency-graph.svg', image + '\n');
console.log('Exported simulated dependency graph from ' + reportPath + ' to docs/images/dependency-graph.svg');
