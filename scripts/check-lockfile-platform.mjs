// Falla si el lockfile restringe por plataforma (os/cpu/libc) una dependencia que no es opcional.
//
// Contexto: regenerar package-lock.json en Windows dejó `"os": ["win32"]` en @vitest/spy sin
// `optional`, y `npm ci` falló con EBADPLATFORM en el runner Linux de CI. Los binarios por
// plataforma legítimos (esbuild, rolldown, lightningcss...) siempre son `optional`.
//
// Uso: node scripts/check-lockfile-platform.mjs [ruta/al/package-lock.json]
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'package-lock.json';
let lock;
try {
  lock = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.error(
    `${file}: no se puede leer como JSON (¿restos de un conflicto de merge?): ${error.message}`,
  );
  process.exit(1);
}
const FIELDS = ['os', 'cpu', 'libc'];

const bad = Object.entries(lock.packages ?? {})
  .filter(([path]) => path !== '')
  .filter(([, pkg]) => !pkg.optional && FIELDS.some((f) => pkg[f] !== undefined))
  .map(([path, pkg]) => ({
    path,
    version: pkg.version,
    restricted: FIELDS.filter((f) => pkg[f] !== undefined).map(
      (f) => `${f}=${JSON.stringify(pkg[f])}`,
    ),
  }));

if (bad.length === 0) {
  console.log(`${file}: OK, ninguna dependencia no opcional restringe la plataforma.`);
  process.exit(0);
}

console.error(`${file}: ${bad.length} dependencia(s) no opcionales restringen la plataforma:`);
for (const b of bad) console.error(`  - ${b.path}@${b.version} (${b.restricted.join(', ')})`);
console.error(
  '\nSuele pasar al regenerar el lockfile en Windows. Quita ese campo de la entrada ' +
    '(si el registro no lo declara) y comprueba con `npm view <paquete>@<versión> os cpu`.',
);
process.exit(1);
