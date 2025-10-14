# 📊 Diagramas de Flujo del Proyecto

Esta carpeta contiene los diagramas de flujo que documentan la lógica de recolección y modificación de datos del Sistema de Información Geográfica de Consultorios Pediátricos.

## 📁 Archivos

### Diagrama 1: Recolección de Datos

- **Fuente:** `1-recoleccion-datos.mmd` (Mermaid)
- **SVG:** `1-recoleccion-datos.svg`
- **Describe:** Proceso completo de importación de datos desde GeoJSON a PostgreSQL

### Diagrama 2: CRUD de Consultorios

- **Fuente:** `2-crud-consultorios.mmd` (Mermaid)
- **SVG:** `2-crud-consultorios.svg`
- **Describe:** Flujo de operaciones Crear, Editar y Eliminar consultorios

### Diagrama 3: Sistema de Reviews

- **Fuente:** `3-sistema-reviews.mmd` (Mermaid)
- **SVG:** `3-sistema-reviews.svg`
- **Describe:** Proceso de visualización y creación de reseñas de consultorios

## 🛠️ Uso

### Visualizar SVG

Los archivos `.svg` pueden abrirse directamente en:

- Navegadores web (Chrome, Firefox, Edge)
- Editores de imágenes (Inkscape, Adobe Illustrator)
- Markdown viewers
- Documentación técnica

### Editar Diagramas

Para modificar los diagramas:

1. Editar el archivo `.mmd` correspondiente
2. Regenerar el SVG con Mermaid CLI:

```bash
mmdc -i diagrams/1-recoleccion-datos.mmd -o diagrams/1-recoleccion-datos.svg
```

O regenerar todos:

```bash
mmdc -i diagrams/1-recoleccion-datos.mmd -o diagrams/1-recoleccion-datos.svg && \
mmdc -i diagrams/2-crud-consultorios.mmd -o diagrams/2-crud-consultorios.svg && \
mmdc -i diagrams/3-sistema-reviews.mmd -o diagrams/3-sistema-reviews.svg
```

## 📖 Sintaxis Mermaid

Los archivos `.mmd` usan sintaxis Mermaid flowchart:

- Más info: https://mermaid.js.org/syntax/flowchart.html
- Editor online: https://mermaid.live/
