# Instalador local PRT_CHRT

## Requisitos

- Windows PowerShell 5.1 o PowerShell 7.
- Node.js LTS 20 o superior.
- MySQL 8.x local en `127.0.0.1:3306`.
- MySQL Workbench para ejecutar los scripts de base de datos.

## Instalación

También puede ejecutar `powershell -ExecutionPolicy Bypass -File installer/install-local.ps1` desde la raíz del proyecto.

1. Copiar `.env.local.example` a `.env`.
2. Completar `MYSQL_PASSWORD` con la clave local de `midatech_dist_cons`.
3. Ejecutar en Workbench los scripts `database/001` a `database/007` según el estado del servidor.
4. En PowerShell ejecutar:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test -- --run
npm.cmd start
```

5. Verificar `http://localhost:3000/health` y abrir `http://localhost:3000/simulador`.

La API solo consulta las tablas PNL mediante `SELECT` y escribe exclusivamente en `midatech_chrt_dist`. La Caja conserva el ticket; Evaluador registra las salidas mediante el endpoint de SW-MAQUINARIA.
