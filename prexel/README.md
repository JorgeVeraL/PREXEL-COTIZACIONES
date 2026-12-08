# PREXEL COTIZACIONES

Sistema local para generar cotizaciones de servicios informáticos de **PREXEL TECNOLOGÍAS**.
Todo funciona en tu equipo: sin base de datos, sin servidores, sin cuentas y sin enviar datos a internet.

## Ejecutar

```bash
npm install
npm run dev        # desarrollo: http://localhost:5173
npm run build      # producción en /dist
npm run preview    # prueba la versión compilada
npm test           # pruebas de importe en letras, folios, fechas y formato
```

Requiere Node.js 18 o superior. Solo `npm install` necesita internet (una vez); la aplicación ya instalada no.
Fuentes, iconos y librerías se incluyen dentro del proyecto.

## Primer uso
1. **Configuración empresarial**: carga tu logotipo (PNG, JPG o SVG) y revisa tus datos.
2. **Nueva cotización**: cliente, servicio, importe total → *Revisar vista previa*.
3. Descarga **PDF** o **PNG** (se guarda automáticamente en el historial con su folio).

## Dónde se guardan los datos
| Dato | Almacenamiento |
|---|---|
| Configuración, preferencias, contadores de folio, versión de datos | LocalStorage |
| Cotizaciones, clientes, logotipo | IndexedDB |

Los datos pertenecen al navegador (o a la app de escritorio) y al *origen* desde el que se abren:
`localhost:5173` (dev) y `localhost:4173` (preview) son almacenes distintos. Usa siempre la misma forma de abrirla
o traslada tus datos con un respaldo. **Borrar los datos del navegador borra la información: haz respaldos.**

## Folios
`PREX-AAAA-NNN`. El contador por año se guarda aparte de las cotizaciones: al eliminar una cotización su folio **no se reutiliza**.
Editar conserva el folio; duplicar asigna uno nuevo.

## Respaldos
*Respaldos y recuperación* exporta un JSON (`PREXEL_RESPALDO_AAAA-MM-DD.json`) con cotizaciones, clientes, configuración,
logotipo, preferencias y contadores. Al importar se valida estructura e integridad, se muestra un resumen y se pide confirmación.
- **Combinar**: agrega lo que falta, no toca lo existente.
- **Reemplazar todo**: deja el equipo idéntico al respaldo (antes descarga automáticamente un respaldo de seguridad).

## Versión de escritorio para Windows (Electron)
```bash
npm install --save-dev electron electron-builder   # una sola vez
npm run build && npm run electron                  # abrir como programa
npm run electron:build                             # genera instalador en /release
```
Coloca tu icono en `build/icon.png` (ver `build/LEEME_ICONO.txt`). La app de escritorio sirve los archivos con un protocolo propio
(`app://`), bloquea toda solicitud de red externa y conserva los datos en la carpeta de usuario de Windows.
Importante: los datos de la versión web y de la de escritorio son independientes; pásalos con un respaldo.

## Notas
- El PDF usa texto real (seleccionable) con Helvetica; símbolos fuera del alfabeto latino (p. ej. emojis) no aparecen en el PDF, sí en el PNG.
- Importe máximo: $999,999,999,999.99.
- Vigencia predeterminada: 15 días (editable en Configuración). No se agregan garantías, plazos ni condiciones que no escribas.

## Estructura
```
src/components   UI reutilizable (botones, campos, modales, avisos, layout)
src/modules      quotes · clients · export (PDF/PNG/imprimir/compartir) · settings · backup · dashboard
src/storage      IndexedDB y LocalStorage, versión de esquema y migraciones
src/state        almacén central de datos
src/utils        formato MXN, importe en letras, fechas, folios
src/styles       estilos (base, layout, componentes, documento, impresión)
electron/        proceso principal de la app de escritorio
```
