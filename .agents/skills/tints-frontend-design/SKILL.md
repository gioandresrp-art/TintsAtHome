---
name: tints-frontend-design
description: Define, design, or critique distinctive frontend experiences for TintsAtHome-Web, including the automotive home page, tint configurator, and mobile interfaces. Use for art direction, typography, composition, cinematic motion, and interaction design within the requested scope.
---

# Dirección de diseño para Tints At Home

**Atribución y aviso de modificación.** Adaptación al español de la metodología [Frontend Design de Anthropic](https://github.com/anthropics/skills/blob/41bbe19d1a1a7eaab5e7bb9050a417e5c6cffc8f/skills/frontend-design/SKILL.md). Este archivo modifica el original para Codex y Tints At Home e incorpora un flujo de investigación con 21st.dev, criterios móviles y pautas de interacción. Licencia [Apache 2.0](LICENSE.txt).

## Del brief a la dirección artística

1. Lee el brief y las instrucciones del proyecto. Identifica el público, la decisión que debe facilitar la interfaz y las convenciones de marca aplicables. Trabaja con contenido real y busca rasgos propios del producto, como la transmisión de luz a través del cristal, la diferencia entre tonos o la instalación a domicilio, según el encargo.
2. Formula una dirección en una frase y define un sistema breve de color, tipografía, composición y movimiento. Asigna roles a la paleta, una escala clara a una o dos familias tipográficas y un propósito a cada cambio de alineación o densidad. Prueba cómo se parten los titulares en móvil y busca líneas cómodas de leer en texto corrido.
3. Contrasta el esquema con el brief antes de implementar. Si la misma composición serviría para cualquier negocio, revisa el encuadre, la jerarquía o el contenido hasta que expresen algo propio del producto. Usa numeración para secuencias reales, divisores para agrupar información y etiquetas para orientar. Revisa el uso repetitivo de tarjetas idénticas, degradados, etiquetas en mayúsculas y efectos de entrada.

## Referencias con 21st.dev MCP

- Con una dirección preliminar y el servidor disponible, ejecuta una búsqueda de solo lectura con `search` por cada necesidad relevante. Para un rediseño amplio, prueba por separado un hero automotriz con vídeo o secuencia de imágenes, un selector de tonos con vista previa y una transición vinculada al desplazamiento.
- Evalúa miniaturas y demos de movimiento cuando estén disponibles. Compara el encuadre, la interacción, el comportamiento táctil y los requisitos con el brief y el proyecto. Registra los enlaces elegidos y qué patrón concreto aporta cada referencia. Si el catálogo solo ofrece una parte de la interacción, identifica qué parte cubre.
- Adapta los patrones a la marca y a los componentes que ya usa el proyecto. La búsqueda puede hacerse durante una exploración de solo lectura. Cualquier incorporación de código o dependencias debe ajustarse al alcance autorizado. Si el MCP no está disponible, puedes trabajar con las referencias del brief y del repositorio.

## Composición, movimiento y respuesta

- Elige un protagonista para el hero, como un encuadre del vehículo que muestre el efecto del tinte o una demostración breve del configurador. Coordina recorte, contraste, ritmo y posición de la acción principal para que la imagen y el texto se lean bien juntos.
- Concentra el movimiento ambiental en una secuencia con un propósito claro. Coordina duraciones y curvas entre estados relacionados y mantén legible la acción principal durante una revelación. Para vídeo, secuencias de imágenes o escenas 3D, considera una imagen inicial ligera y una variante estática que mantenga el contenido y las acciones con `prefers-reduced-motion`.
- Usa microinteracciones para explicar qué cambió. En un selector de tintes, sincroniza el estado seleccionado, su etiqueta y la vista previa. Diseña estados de foco, pulsación, carga, éxito y error donde correspondan. Usa texto directo y consistente para acciones y recuperación de errores.
- Define la composición móvil desde el boceto. Reencuadra imágenes para pantallas estrechas, comprueba que los controles sean cómodos al tacto y que las acciones funcionen con teclado y sin depender del hover. Mantén foco visible, contraste suficiente y acceso a los controles durante la animación.

## Revisión

En una propuesta, entrega la dirección, las decisiones visuales que la sostienen y los enlaces de referencia. Cuando el encargo autorice implementación, revisa capturas de móvil y escritorio si el entorno lo permite, recorre la interacción principal y comprueba teclado y movimiento reducido. Ajusta cualquier elemento que compita con el protagonista, oculte información o se sienta intercambiable con una plantilla.
