# 1537

Propuesta de rediseño de la web de **1537 Gastrobar** (Pasto, Nariño): página principal, carta y reserva de mesas en 3D.

> Es un **concepto** para mostrar al cliente. No está conectado al sistema real de reservas ni a la base de datos de la carta.

## Cómo verlo

**En línea:** https://estick01.github.io/1537/ (se publica solo con GitHub Actions cada vez que se sube algo a `main`; ver `.github/workflows/deploy.yml`).

**En local:** las páginas usan módulos de JavaScript, así que no funcionan abriendo el archivo con doble clic. Hay que servir la carpeta:

```powershell
python -m http.server 5541
```

Luego abre:

- Inicio: http://localhost:5541/
- Carta: http://localhost:5541/menu/index.html
- Reservas en 3D: http://localhost:5541/reservas/plano.html

Necesita internet: fotos, tipografías, GSAP, Lenis y Three.js se cargan desde la web.

## Qué hay

| Carpeta | Contenido |
|---|---|
| `index.html`, `css/`, `js/` | Página principal: hero con el arco que se abre al hacer scroll, carta en recorrido horizontal, noches, video de la casa y visita. |
| `menu/` | Carta: portada con botellas, capítulos de color por categoría, lista con búsqueda y detalle de cada producto. Datos en `menu/carta.js` (116 productos tomados de 1537pasto.com/menu el 2026-12-01). |
| `reservas/` | Salón en 3D (Three.js) con vuelo de cámara a cada mesa, vista desde el asiento y pase de mesa. `plano-2d.html` es la versión de respaldo sin 3D. |

## Pendiente para producción

- Conectar la carta al mismo sistema que alimenta 1537pasto.com/menu (hoy los datos están congelados).
- Conectar las reservas a la disponibilidad real (hoy es **simulada**) y a las capacidades de cada mesa.
- Confirmar con el bar el horario del martes ("Martes Chill").
