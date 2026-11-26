# Landing de clase nueva con anotación de interesados

Landing de un servicio nuevo de un estudio de pilates: **Pilates reformer para principiantes**. Presenta el curso, lo compara con la clase de suelo que ya existe y recoge a los interesados por turno. Muestra en vivo qué turnos tienen el cupo completo y manda los registros que sobran a una lista de espera con su posición. Todo funciona en el navegador con `localStorage`.

**Demo:** https://peperuizsanchez8-wq.github.io/pilates-reformer/

> «Estudio Alba Pilates», los precios y todos los interesados son datos de prueba.

**Stack:** React 18, Tailwind CSS 3, Vite 5 y `localStorage`. El build genera un único `index.html` autocontenido.

## Cómo correrlo en local

Requisitos: Node 18 o superior.

```bash
git clone https://github.com/peperuizsanchez8-wq/pilates-reformer.git
cd pilates-reformer
npm install
npm run dev        # abre http://localhost:5173/app.html
npm run build      # genera el HTML autocontenido y lo copia a index.html
```

GitHub Pages sirve `index.html` desde la raíz (Settings → Pages → `main` / `/ (root)`). Ese archivo también funciona abierto con doble clic.

El repositorio es plano, sin subcarpetas: `app.html` es la entrada de desarrollo de Vite e `index.html` es el build compilado.

## Estructura

| Archivo | Contenido |
|---|---|
| `config.js` | **Configuración única:** curso y precio (`CURSO`), comparación, **arreglo `TURNOS`** con su cupo, niveles, preguntas frecuentes y clave de `localStorage` |
| `logic.js` | Lógica pura sin React: validación, unicidad de email, decisión cupo o reserva, datos de ejemplo y persistencia |
| `App.jsx` | Interfaz: encabezado, presentación, comparación, grilla de turnos, preguntas frecuentes, formulario y vista del estudio |
| `main.jsx`, `index.css`, `app.html` | Arranque de React, estilos de Tailwind y entrada de desarrollo |
| `index.html` | Build listo para publicar (no editar a mano) |

## Cambiar turnos, cupos y precio

En `config.js`:

```js
export const CURSO = { nombre: '…', precioMensual: 69, … }
export const TURNOS = [
  { id: 'lun-09', dia: 'Lunes', horario: '09:00 – 09:55', cupo: 4 },
  …
]
```

- La grilla, los desplegables y los contadores se generan a partir de `TURNOS`.
- **No cambies el `id` de un turno que ya tenga registros guardados**, porque los registros lo referencian.
- Después de editar, ejecuta `npm run build`.

## Datos de ejemplo y cómo reemplazarlos

En la primera visita, cuando la clave no existe, se cargan los cuatro turnos (cupo de 4 cada uno) y **8 registros** (`RF-0001` a `RF-0008`):

| Turno | Con plaza | Lista de espera |
|---|---|---|
| Lunes 09:00 | 4, **cupo completo** | 1 (RF-0005, posición 1) |
| Miércoles 19:00 | 2 | 0 |
| Viernes 18:00 | 0 | 0 |
| Sábado 10:00 | 1 | 0 |

La numeración sigue en `RF-0009`.

- **Reemplazarlos:** editar `datosEjemplo()` en `logic.js`. Para arrancar vacío, devolver `{ registros: [], siguiente: 1 }`.
- **Volver al estado inicial:** botón «Restablecer datos de ejemplo» en la vista del estudio. Solo reescribe la clave propia.

## Clave de localStorage

- **Clave:** `estudioAlba.reformerInteresados.v1`
- **Formato:** `{ "registros": [ … ], "siguiente": 9 }`
- La app no lee, borra ni limpia otras claves. Solo hace `getItem` y `setItem` sobre la suya.

Consulta: `JSON.parse(localStorage.getItem('estudioAlba.reformerInteresados.v1'))`.

## Cómo se decide si un registro entra en cupo o en reserva

`decidirEstado()` en `logic.js` se ejecuta **en el momento de guardar**:

```
ocupadas = registros con turno1 == T y estado == 'cupo'
si ocupadas < cupo(T)  → estado 'cupo'
si no                  → estado 'reserva', posicion = (registros en reserva de T) + 1
```

El estado y la posición se guardan con el registro. La confirmación lo explica («Lista de espera · posición 2 · código RF-0010») y, antes de enviar, el formulario avisa si el turno elegido ya está completo.

## Reglas y pruebas

### Modelo de datos

```
Turno     { id, dia, horario, cupo }
Registro  { codigo: 'RF-0001', nombre, email (normalizado), nivel, turno1, turno2 | '',
            clasePrueba: bool, comentario, estado: 'cupo'|'reserva', posicion: n|null, creado }
```

### Validaciones

| Campo | Regla |
|---|---|
| Nombre | Obligatorio |
| Email | Obligatorio, con formato válido y **único** en toda la convocatoria |
| Experiencia | Obligatoria: Nunca hice pilates, Hago pilates suelo o Ya usé reformer |
| Turno preferido | Obligatorio |
| Segundo turno | Opcional y **distinto del primero** |
| Clase de prueba | Casilla opcional |
| Comentario | Opcional, hasta 300 caracteres, con contador |

Cada error se muestra debajo de su campo.

### Regla «preferencias sin doble ocupación»

- **Solo el primer turno consume cupo.** El segundo turno se guarda y se muestra como «N como 2.ª opción», pero no ocupa plazas, no cuenta para «Cupo completo» y no cambia la posición de ninguna lista de espera.
- **El email es único** y se compara sin espacios de borde y en minúsculas (`"  ANA@test.com "` es igual que `ana@test.com`). Un registro repetido se rechaza **antes** de guardar, así que ningún contador cambia.
- **El segundo turno no puede ser igual al primero.**

### Prueba guiada y resultado observado

Ejecutada en Chrome sin interfaz (Playwright) a 360 px de ancho, partiendo de los datos de ejemplo. El formato es *con plaza + en reserva*.

| # | Acción | Esperado | Observado |
|---|---|---|---|
| 0 | Abrir la página | Lun 4+1 (completo), Mié 2, Vie 0, Sáb 1 | `lun 4+1*, mie 2, vie 0, sab 1` ✔ |
| 1 | `ana@test.com`, turno 1 Miércoles y turno 2 Viernes | Sube solo el Miércoles; RF-0009 con plaza | `mie 3, vie 0`; «Anotado · código RF-0009» ✔ |
| 2 | Repetir con `"  ANA@test.com "` invirtiendo los turnos (Viernes y Miércoles) | Se rechaza y no cambia ningún contador | «Este email ya está anotado (código RF-0009)»; contadores iguales ✔ |
| 3 | Turno 1 = turno 2 = Sábado | Error en el segundo turno | «El segundo turno tiene que ser distinto del primero» ✔ |
| 4 | Turno 1 Lunes (completo) | Lista de espera con posición | «Lista de espera · posición 2 · código RF-0010»; `lun 4+2` ✔ |
| 5 | Nombre vacío, email `mal@x` y sin turno | Errores bajo cada campo | Los tres errores ✔ |
| 6 | Recargar | Todo persiste y la numeración sigue | Contadores iguales y RF-0011 tras el reintento ✔ |
| 7 | Ancho a 360 px | Sin scroll horizontal | `scrollWidth` = 360 ✔ |

### Probar un guardado fallido

1. Completar el formulario con datos válidos.
2. En la vista del estudio, marcar **Simular fallo de guardado**.
3. Enviar. Aparece «No pudimos guardar tu registro. Lo que escribiste sigue aquí» y todos los campos conservan lo escrito. Los contadores no cambian.
4. Desmarcar la casilla y volver a enviar: se guarda con el código siguiente.

Observado: el email seguía en el campo y el reintento se guardó como RF-0011. El mismo camino se activa si `localStorage` no está disponible, porque el guardado va dentro de `try/catch`.

### Otras claves intactas

Observado: se creó la clave `otra`, se recargó la página y en `localStorage` quedaron solo `otra` (intacta) y la clave propia.

## Verificación manual

- [ ] Primera carga: el Lunes aparece con «Cupo completo» y 1 en espera; el resto según la tabla de datos de ejemplo.
- [ ] «Me interesa» lleva al formulario.
- [ ] Las tres preguntas frecuentes se abren y se cierran.
- [ ] Pasos 1 a 7 de la prueba guiada.
- [ ] El aviso de turno completo aparece antes de enviar.
- [ ] El guardado fallido conserva lo escrito.
- [ ] Se usa con comodidad en un móvil de 360 px.

## Pendiente para producción

Backend y persistencia compartida, avisos por email a la lista de espera, dominio, políticas legales y contenidos definitivos. `logic.js` no depende de React y se puede reutilizar en el servidor.
