# Foro Nahual · Propuesta web

Sitio estático, sin instalación ni compilación. HTML, CSS y JavaScript; fotografías descargadas del lugar. Conserva las clases y el orden del esqueleto de Jose.

## Abrir y publicar

Abre `dist/index.html`. Para publicar en GitHub Pages, sube **el contenido** de `dist/` a la raíz de tu repositorio. Deben quedar `index.html`, `assets/` y `FUENTES.md` en la raíz. En Settings → Pages selecciona Deploy from a branch, main, /(root). Deja Custom domain vacío si utilizas el dominio gratuito de GitHub. Los recursos tienen rutas relativas y funcionan bajo el nombre del repositorio.

El ZIP de entrega ya contiene esos archivos en la raíz, listos para subir sin la carpeta dist.

## Estructura conservada

- header con Inicio, Reservaciones y Menú.
- `.sliders` y `#slide-2`, `#slide-3`, `#slide-1`, en ese orden.
- `#promotions` con cuatro `.circle-choice`.
- `#menu`, `#menu-section`, `#search-bar`, `.rounded`, `.squared-options`, `.menu-item`, `.menu-title`, `.menu-description` y `.menu-price`.
- `.reservacion` y `.reservation-info`, seguidos por footer.

## Qué funciona

- Carrusel automático con fundido, controles visibles y progreso que se conserva al pausar, mantener pulsado, cambiar de pestaña o abrir la galería. En escritorio también se pausa al colocar el cursor o el foco sobre él.
- Última selección prioritaria si se cambia repetidamente mientras carga una fotografía. Las imágenes ya presentes no se recargan al tocar.
- Filtros de categoría y búsqueda que ignora acentos; estado vacío para postres y búsquedas sin coincidencias.
- Galería de 11 imágenes, controles, teclado, Escape y gestos horizontales. La imagen anterior permanece hasta cargar la siguiente.
- Navegación móvil y enlaces a secciones, redes, Maps, teléfono y cartelera de Passline.
- Solicitud de reserva con fecha mínima, hora, personas y plan. Conserva los campos en la sesión, muestra un resumen y permite copiarlo para compartirlo con el foro. No confirma disponibilidad ni procesa pagos.
- Movimiento reducido según la preferencia del dispositivo y alternativas para Clipboard, almacenamiento y dialog no disponibles.

## Editar contenido

- Texto, enlaces y opciones: `index.html`.
- Paleta, tamaños y tiempos: variables al inicio de `assets/style.css`.
- Duración de cada fotografía: `slideDuration` en `assets/app.js`.
- Galería: arreglo `photos` en el mismo archivo.
- Cada tarjeta del menú debe conservar `data-category` y actualizar `data-search` al modificar su contenido.
- Para añadir un platillo, duplica un article.menu-item, coloca la foto real y usa una de las cuatro categorías existentes. Actualiza `data-view-photo` únicamente si esa fotografía existe en el arreglo de galería, o elimina el botón de ampliar.
- Postres aparece sin platillos hasta recibir una carta confirmada; no se han inventado precios ni promociones.

## Contenido pendiente del negocio

Carta y precios actuales, horarios, dirección detallada, próximos eventos, enlace de boletos específico y canal oficial de mensajería para reservas. La consulta de redes tuvo restricciones y el sitio oficial no respondió. No existe un panel de administración ni una base de datos de reservas en esta propuesta estática.

Las 11 fotografías originales descargadas se incluyen en `originales/` dentro del ZIP. El sitio utiliza WebP optimizado y variantes pequeñas. Consulta `FUENTES.md` para la procedencia de cada archivo y confirma los permisos del material antes de lanzar el sitio como oficial.
