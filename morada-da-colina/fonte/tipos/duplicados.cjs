// Acha função declarada duas vezes no mesmo escopo (em JavaScript a segunda substitui a primeira sem avisar:
// foi assim que a função ik2 dos cães apagou a da bicicleta). O tsc não reclama disso em arquivo .js.
// Uso: node tipos/duplicados.cjs .tipos/engine.js  -> imprime "linha nome" de cada repetida; sai com 1 se achar.
const fs = require('fs');
let acorn = null;
for (const p of ['acorn', '/opt/npm-tools/node_modules/acorn', '/opt/node-tools/node_modules/acorn']) { try { acorn = require(p); break; } catch (e) { } }
if (!acorn) { console.log('SEM_ACORN'); process.exit(0); }
const ast = acorn.parse(fs.readFileSync(process.argv[2], 'utf8'), { ecmaVersion: 'latest', locations: true });
let ruins = 0;
const visit = (node) => {
  if (!node || typeof node.type !== 'string') return;
  const corpo = node.type === 'Program' || node.type === 'BlockStatement' || node.type === 'StaticBlock' ? node.body : null;
  if (corpo) { const vistos = new Map();
    for (const s of corpo) if (s.type === 'FunctionDeclaration' && s.id) {
      if (vistos.has(s.id.name)) { console.log(`${s.loc.start.line} ${s.id.name} ${vistos.get(s.id.name)}`); ruins++; } else vistos.set(s.id.name, s.loc.start.line); } }
  for (const k in node) { const v = node[k]; if (k === 'loc') continue;
    if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
};
visit(ast);
process.exit(ruins ? 1 : 0);
