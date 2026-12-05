# Buscador de registros

Aplicación estática en HTML, CSS y JavaScript para consultar una tabla y filtrar por columnas.

## Uso local
1. Descarga y descomprime el proyecto.
2. Abre `index.html` en un navegador moderno.
3. Pulsa **Seleccionar archivo** y carga tu archivo `.md`, `.csv` o `.json`.
4. Usa los filtros; puedes combinar varios. En Apellidos y nombres puedes escribir partes iniciales de palabras separadas por espacios: por ejemplo, `ag be` encuentra `AGUIRRE BENDEZU DORKAS SALOME`.
5. Pulsa **Exportar resultados CSV** para descargar únicamente las filas filtradas.

El archivo Markdown debe tener una tabla con las columnas:
`N | APELLIDOS Y NOMBRES | DISCAPACIDAD | DNI | Mesa de sufragio`.

## Publicar en GitHub Pages
1. Crea un repositorio en GitHub.
2. Sube `index.html`, `styles.css`, `app.js` y `README.md`.
3. En el repositorio entra a **Settings → Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)`, guarda.
6. GitHub mostrará la URL pública de tu aplicación.

## Privacidad
La aplicación no contiene una base de datos ni envía archivos a un servidor. El archivo se lee localmente en el navegador y permanece en memoria mientras la página está abierta. No subas datos personales (por ejemplo, DNI o información sobre discapacidad) a un repositorio público ni a una web pública sin contar con la autorización y base legal correspondientes. Publicar la aplicación vacía no publica los datos que cada usuario cargue desde su equipo.


## Búsqueda inteligente
Tanto **Buscar en todas las columnas** como **Apellidos y nombres** aceptan iniciales o comienzos de palabras. Por ejemplo:
- `ag be` encuentra `AGUIRRE BENDEZU DORKAS SALOME`.
- `be ag` también encuentra el mismo registro.
- `7820` puede encontrar un DNI que comience o contenga ese fragmento como palabra.
Los filtros se pueden combinar entre sí.


## Búsqueda inteligente
La búsqueda general y el filtro de nombres admiten varios términos como prefijos de palabras.
Ejemplo: `ag be` encuentra `AGUIRRE BENDEZU DORKAS SALOME`.
También puedes combinar términos con otros filtros por columna.


### Coincidencia por fragmentos
Cada término de búsqueda puede coincidir con cualquier parte de una palabra y los términos pueden escribirse en cualquier orden. Por ejemplo, `ag me` encuentra `AGUIRRE BENDEZU DORKAS SALOME` (`ag` en AGUIRRE y `me` en SALOME).


## Diseño para celular
La interfaz se adapta a pantallas pequeñas: controles táctiles amplios, búsqueda en primer plano, filtros avanzados desplegables y resultados presentados como tarjetas para evitar el desplazamiento horizontal. En pantallas grandes se conserva la tabla.


### Vista compacta para teléfonos
En pantallas de hasta 600 px, la interfaz reduce encabezados y espacios, oculta textos auxiliares y muestra un registro por página para facilitar la consulta sin desplazamiento vertical prolongado. En pantallas mayores se mantienen 25 registros por página.
