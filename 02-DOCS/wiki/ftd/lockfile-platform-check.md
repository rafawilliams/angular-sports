---
author: Rafael Williams
branch: ci/lockfile-os-check
status: in-progress
---
# Comprobar en CI que el lockfile no restringe la plataforma

## Intent

El CI de `master` estuvo en rojo porque `package-lock.json` marcaba `@vitest/spy@5.1.2` con
`"os": ["win32"]` y sin `optional`. En el runner Linux, `npm ci` falló con `EBADPLATFORM` (arreglado
en #116).

La causa: regenerar el lockfile en Windows (`npm install`) perdió el `optional: true` de esa
entrada. Los lockfiles anteriores la tenían con `os: win32` **y** `optional: true`, que es válido.
El primer commit con la entrada rota es `0a78fd6` (#114, alinear Angular). El error de CI no
decía qué entrada era el problema, y el #115 se mergeó con el CI en rojo.

## Scope

- Dentro: `scripts/check-lockfile-platform.mjs` (falla si una dependencia no opcional tiene
  `os`, `cpu` o `libc`) y un paso en `ci.yml` antes de `npm ci`.
- Fuera:
  - Proteger `master` exigiendo `build-test` en verde: es un ajuste de GitHub del propietario.
  - Evitar que npm pierda el `optional` al regenerar en Windows: es un bug de npm.

## Checklist

- [x] El script falla con el lockfile roto — prueba: `0a78fd6:package-lock.json` da exit 1 y
      señala `node_modules/@vitest/spy@5.1.2 (os=["win32"])`.
- [x] El script pasa con el lockfile actual — prueba: exit 0.
- [x] El script falla con claridad con JSON inválido — prueba: `813e838:package-lock.json` (restos
      de conflicto) da exit 1 con mensaje, sin stack trace.
- [x] Los lockfiles anteriores válidos no dan falsos positivos — prueba: `b6b88d8` y `236e23b`
      (con `os: win32` + `optional: true`) dan exit 0.
- [x] `ci.yml` es YAML válido con el paso antes de `npm ci` — prueba: parseo con PyYAML.
- [x] Script formateado — prueba: `prettier --check` OK.
- [ ] CI en verde en el PR — prueba: run del PR (corre el paso nuevo en Linux).

## Evidence

- Roto (`0a78fd6`): `1 dependencia(s) no opcionales restringen la plataforma` → exit 1.
- Actual (`master`): `OK, ninguna dependencia no opcional restringe la plataforma` → exit 0.
- No se pudo reproducir `EBADPLATFORM` en local (Windows), ni con `--os=linux`; la prueba de que
  el paso no rompe el CI es el run del PR.

## Next

Commit, PR contra `master` y revisar el run.
