# Generación de personajes y fondos con Google Flow

Guía para quien genere las imágenes de la biblioteca. La lista completa está en
la hoja "Inventario de personajes y fondos (ScratchJr propio)" y en
`inventario.json`.

## 1. Prompt principal

Pegar esto al empezar la conversación con el agente de Flow:

```
Vas a ayudarme a crear la biblioteca de ilustraciones de una app para que niños
de 5 a 8 años aprendan a programar. Los niños eligen un personaje, lo ponen sobre
un fondo y lo hacen moverse, saltar y girar. Todas las imágenes deben parecer de
la misma familia. Respeta SIEMPRE este estilo:

ESTILO
- Ilustración 2D plana, estilo pegatina tierna para niños.
- Formas simples y redondeadas. En personajes con cara: cabeza grande respecto
  al cuerpo.
- Colores planos y sólidos. Prohibido: degradados, texturas, brillos, reflejos,
  sombras proyectadas, efecto 3D, voxel o pixel art.
- Paleta alegre y suave (no neón, no apagada).
- Contorno uniforme de grosor medio en color azul marino muy oscuro (#1E3A4F)
  alrededor de toda la figura y de cada parte importante.
- Cada parte de un solo color (pelo, piel, camiseta, pantalón, zapatos), para
  que el niño pueda repintarla después.
- Ojos grandes, ovalados, negros con un punto de brillo blanco; expresión
  alegre y amable. Todos los personajes usan la misma forma de ojo.

PERSONAJES Y OBJETOS
- Un solo elemento por imagen, de cuerpo entero, centrado y sin cortar.
- Vista de frente o tres cuartos, pose tranquila y estable (puede saludar o
  sonreír, pero sin poses exageradas ni escorzos).
- El personaje debe estar mirando hacia la derecha.
- Fondo blanco liso (#FFFFFF), sin suelo, sin sombra, sin marco, sin escenario.
- Sin texto, letras, números ni logotipos.
- Libertad creativa: agrégale UN detalle divertido que le dé personalidad
  (una gorra, un pañuelo, una mochila, un juguete, un peinado gracioso).
  Solo uno, simple y fácil de reconocer. En la categoría Fantasía los detalles
  pueden ser más locos y mágicos.
- Diversidad: varía tonos de piel, peinados y ropa entre las personas.

FONDOS
- Formato horizontal 4:3, escena completa de borde a borde.
- Mismo estilo plano, pero con colores más suaves y poco contraste que los
  personajes, y sin contorno marcado, para que los personajes resalten encima. Importante: Aunque te pida con poco contraste, no los hagas pálidos.
- Sin personajes ni animales; sin texto.
- Dejar libre el centro y la parte inferior (el "suelo"), que es donde los
  niños pondrán a sus personajes.

Te iré pidiendo las imágenes una por una con este formato:
"[Personaje|Fondo] – Categoría: X – Título: Y – Variante: N".
Antes de cada imagen confirma el estilo y, si hay variantes, haz cada una
claramente distinta (otra edad, pelo, ropa o detalle).
```

## 2. Pedido de cada imagen

```
Personaje – Categoría: Animales – Título: Perro – Variante: 1
```
```
Fondo – Categoría: Naturaleza – Título: Playa de día – Variante: 1
```

Si el estilo se empieza a alejar, volver a pegar el bloque ESTILO y adjuntar como
referencia 2 o 3 personajes ya aprobados.

## 3. Orden recomendado

1. **Lote de prueba:** Perro, Niña (variante 1), Dragón, Manzana, Casa (variante 1),
   y los fondos Parque y Espacio. Pasarlos por todo el proceso (paso 4) y
   probarlos en la app antes de seguir.
2. Elegir 3 o 4 personajes aprobados como **hoja de referencia** de estilo.
3. Generar el resto por categoría, adjuntando siempre la hoja de referencia.

## 4. De la imagen al archivo final

1. Descargar de Flow en la resolución que entregue (no achicar).
2. **Personajes:** quitar el fondo blanco en Canva (Quitar fondo) y exportar
   PNG con transparencia. **Fondos:** no hace falta.
3. Vectorizar el PNG grande (Vectorizer.ai, Illustrator "Calco de imagen" o
   Inkscape "Vectorizar mapa de bits"), con la menor cantidad de colores que
   mantenga el dibujo (normalmente 8 a 16).
4. Exportar **SVG** con el nombre de la columna "Archivo" de la hoja. Si hay
   variantes, agregar el número: `p-nina-1.svg`, `p-nina-2.svg`.
5. Guardar en dos carpetas: `personajes/` y `fondos/`.

## 5. Revisión antes de entregar

- [ ] Se parece a los personajes de la hoja de referencia.
- [ ] Contorno oscuro continuo, colores planos, sin sombras ni degradados.
- [ ] Personaje entero, sin restos de fondo blanco alrededor.
- [ ] Un solo detalle divertido (salvo Fantasía).
- [ ] Sin texto ni logotipos.
- [ ] El SVG pesa menos de 300 KB (si pesa más, reducir colores al vectorizar).
- [ ] Nombre de archivo correcto.
