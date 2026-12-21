# TeleOps Vue — Entorno Local y Evolución (OCA TICS)

Plataforma local **Vue 3 + TypeScript + Pinia + Express + SQLite (libSQL)** con paridad de esquema (`20` tablas), seguridad RBAC (`8` roles + HMAC-SHA256), máquina de `11` estados y ledger de bonificaciones frente a producción (`PRINCIPAL @196`).

## Repositorios Oficiales (GitHub)

| Entorno | Repositorio | Rama |
| :--- | :--- | :---: |
| **Entorno Local (`teleops-vue`)** | https://github.com/MiguelMEAC/teleops-vue | `main` |
| **Producción GAS (`PRINCIPAL @196`)** | https://github.com/MiguelMEAC/TICKETS-PRINCIPAL | `main` |

## Comandos Principales (Windows PowerShell)

```powershell
# 1. Importar base de datos real desde Excel (20 hojas -> data/teleops_vue.db)
npx.cmd tsx scripts/import-excel.ts data/BD_TICKETS_ACTUAL.xlsx

# 2. Arrancar API local (:3001) + Frontend Vite
npm.cmd run dev:all

# 3. Validar tipos TypeScript y suite aislada M2 (Auth/RBAC, 11 estados, Ledger)
npx.cmd tsc --noEmit
npx.cmd tsx scripts/test-m2.ts
```

> Los archivos de datos (`data/*.db*`, `data/*.xlsx`, `data/.auth_secret`) están protegidos en `.gitignore` y nunca se suben al repositorio remoto.
