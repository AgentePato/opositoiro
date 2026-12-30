# TAI test

Preguntas tipo test, supuestos prácticos y retos de código para preparar la oposición de **Técnicos Auxiliares de Informática (C1), convocatoria 2026**. Funciona en el navegador.

**Entrar: <https://agentepato.github.io/opositoiro/>**

## Qué hay

- **Tipo test.** Los 34 temas del temario oficial. Puedes hacer una mezcla, un tema suelto o un test a medida por tema y dificultad.
- **Supuestos prácticos.** Un caso y 20 preguntas, con la explicación al momento o al final.
- **Simulacro.** 80 preguntas y un supuesto en 120 minutos. También está el examen oficial de 2025, corregido con la plantilla definitiva.
- **Retos de código.** SQL que se ejecuta de verdad, terminal (PowerShell, Linux, Git, Docker, Cisco), ordenar código, predecir la salida, encontrar el error, relacionar conceptos y cálculo.
- **Mascota.** Un apartado opcional: un pato que come, crece y se viste con lo que se gana estudiando. Los premios se apuntan ahí y no interrumpen los test.

Cada fallo resta un tercio de un acierto y las preguntas en blanco no restan, como en el examen.

## Cómo se repiten las que fallas

Cada pregunta está en una caja, del 0 al 5. Si la aciertas, sube y tarda más en volver: 1, 3, 7, 16 y 35 días. Si la fallas, vuelve a la caja 0 y toca repasarla ese mismo día. Además, en cualquier mezcla las falladas salen más a menudo.

El progreso se guarda solo en tu navegador. Con una cuenta de Google, en *Progreso → Cuenta*, se guarda también en Internet y pasa de un dispositivo a otro. Además puedes guardarlo en un fichero.

Las cuentas usan Firebase. La configuración está en `js/config-nube.js` y las reglas que impiden ver el progreso de otra persona, en `firestore.rules`. Si copias este proyecto, pon ahí los datos del tuyo, o `null` para no tener cuentas.

## De dónde salen las preguntas

| `origen` | Qué es | `verificada` |
|---|---|---|
| `apuntes` | Tests y supuestos de unos apuntes de 2026 | `false`, salvo las revisadas contra su fuente |
| `oficial-2025` | Examen oficial de ingreso libre de 2025, modelo A, sin las anuladas. Las explicaciones son de este proyecto | `true`: la respuesta es la de la plantilla definitiva |
| `nueva` | Escritas para este proyecto | `true` solo si se comprobó con la fuente o ejecutando el código |

`verificada: false` no significa que esté mal, sino que nadie la ha contrastado con la fuente original. La dificultad de las preguntas de los apuntes es aproximada: se calculó por su longitud, sus cálculos y su código.

No es una web oficial. Ante la duda, manda el BOE.

## Abrirla en tu ordenador

En Mac, doble clic en `Abrir web.command`. En cualquier sistema, `python3 -m http.server` en esta carpeta y abrir <http://localhost:8000>. Abrir `index.html` directamente no funciona, porque el navegador no deja leer las preguntas.

## Añadir o corregir preguntas

Cada tema es un fichero, `preguntas/b1/t01.json`:

```json
{
  "id": "b1-t01-001",
  "pregunta": "…",
  "respuestas": ["…", "…", "…", "…"],
  "correcta": 2,
  "explicacion": "…",
  "fuente": "Art. 57.1 CE",
  "dificultad": "media",
  "verificada": true,
  "origen": "nueva"
}
```

`correcta` va de 1 a 4. Las respuestas se barajan al mostrarlas, así que la explicación no puede decir «la opción b)». El texto entre `` ` `` se muestra como código.

No cambies el `id` de una pregunta publicada: es lo que une cada pregunta con el progreso guardado.

Antes de subir cambios:

```
node validar.js
node --test pruebas/*.test.js
```

GitHub pasa las dos comprobaciones en cada pull request. Hace falta Node 22 o posterior; no hay nada que instalar.

## Cómo está hecha

HTML, CSS y JavaScript sin framework ni compilación. `js/motor.js` y `js/juego.js` tienen las reglas, sin tocar la pantalla, y `js/vistas/` tiene las pantallas. El taller de SQL usa [sql.js](https://github.com/sql-js/sql.js) (licencia MIT, en `vendor/sqljs`).
