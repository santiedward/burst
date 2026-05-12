# LZR Focus

**Por Lanzer** — Pomodoro con tareas, notas y ritual diario. Diseñado para creativos que pelean con la procrastinación.

## Qué es

Una app de foco profundo que funciona como Pomodoro, pero con cosas que las apps genéricas no traen:

- **Pantalla matutina diaria** que te enseña pendientes de ayer, te deja agregar nuevas tareas y fijar una meta de "disparos" para hoy
- **Tareas que se arrastran** automáticamente si no las cierras
- **Notas tipo Google Keep** con colores, búsqueda y opción de convertir nota en tarea
- **Ultra Focus** — modo pantalla limpia, sin distracciones
- **Modo compacto flotante** — solo el contador, mientras trabajas en otras apps
- **Tres temas**: claro, oscuro, sepia/papel
- **Botón de pánico** — si te llega algo urgente, lo pulsas y la app pausa correctamente sin romperte la racha
- **Cierre semanal los lunes** — al abrir cada lunes, te muestra cómo te fue la semana pasada
- **Horario sabatino** — sábado se cierra a las 12:30, domingo apagado
- **Frase del día** — citas curadas de creativos del oficio (Ogilvy, Vignelli, Paula Scher, Rams, Jobs, Ive, Eames…)
- **Funciona sin internet** una vez instalada
- **Exportar/importar** tus datos en JSON
- **Atajos de teclado**

Un "disparo" es un ciclo de foco (Lanzer = launcher, los pomodoros son disparos).

---

## Cómo instalar en tu PC con Windows

1. Descomprime esta carpeta en algún lugar de tu disco (por ejemplo `C:\Users\David\LZR Focus`).
2. Abre **Chrome** o **Edge**.
3. En la barra de direcciones escribe `file:///` y arrastra el archivo `index.html` al navegador. Alternativamente, doble clic al `index.html` y se abrirá en tu navegador por defecto.
4. Cuando se cargue la app, en la barra de direcciones aparecerá un pequeño icono de "Instalar" (suele ser un monitor con flecha hacia abajo, o tres puntos > "Instalar LZR Focus").
5. Clic en **Instalar**. Listo: ahora tienes LZR Focus como una aplicación de escritorio, con su propio icono, sin barra del navegador. Aparece en el menú de Inicio.

> **Tip**: si quieres anclarla a la barra de tareas, clic derecho sobre el icono en el escritorio > "Anclar a la barra de tareas".

### Si no aparece el botón "Instalar"

Algunos navegadores no muestran el botón cuando abres desde `file://`. Solución rápida:

1. Instala un servidor local sencillo. La forma más simple: abre PowerShell en la carpeta donde está LZR Focus y ejecuta:
   ```
   python -m http.server 8000
   ```
   (Si no tienes Python, descárgalo en python.org — viene con `http.server` listo.)

2. Abre Chrome y ve a `http://localhost:8000`.
3. Ahora sí aparecerá el botón "Instalar".

---

## Cómo usarla

### El día empieza con la pantalla matutina

Cada vez que abres LZR Focus en un día nuevo, se te muestra:

- Cuántos disparos cerraste ayer
- Pendientes de días anteriores (puedes archivarlas todas con un botón si ya no te interesan)
- Un input para agregar las tareas de hoy
- Tu meta de disparos del día (+/- para ajustar)

Pulsa **Empezar el día** y arrancas.

### El foco

- Pulsa **Iniciar** o presiona la barra espaciadora
- Si la opción "Iniciar siempre en :00 o :30" está activada, el primer disparo se sincronizará con la media hora más cercana
- Puedes elegir qué tarea trabajar en el próximo disparo: en la lista de tareas, pasa el cursor sobre una y pulsa el ícono ◎

### Ultra Focus

Pulsa **Ultra Focus** o `U`. Pantalla limpia, solo el contador y la tarea actual. Esc para salir.

### Modo compacto

Pulsa el ícono de ventana en el header o `C`. La app se reduce a un widget flotante en la esquina inferior derecha, perfecto mientras trabajas en otras apps.

### Botón de pánico

¿Algo urgente? Pulsa **Pánico**: el disparo se pausa correctamente, anotas qué pasó (opcional), y retomas cuando vuelvas. No rompe la racha ni descalifica el disparo.

### Notas

Pestaña **Notas**. Escribe título y contenido, elige un color (default, amarillo, verde, azul, rosa, naranja, púrpura), guarda. Puedes buscar entre todas con el campo de búsqueda. Si una nota debería ser una tarea, pulsa "a tarea" en el menú de la nota y se mueve.

---

## Atajos de teclado

| Tecla | Acción |
|---|---|
| **Espacio** | Iniciar / Pausar / Continuar |
| **R** | Reiniciar el ciclo |
| **S** | Saltar fase actual |
| **T** | Ir a Tareas y agregar nueva |
| **C** | Entrar/salir modo compacto |
| **U** | Entrar/salir Ultra Focus |
| **Esc** | Salir de Ultra Focus / Cerrar modales |

---

## Configuración

En el botón de engranaje (arriba a la derecha) puedes ajustar:

- Duración de enfoque, descanso corto, descanso largo
- Cuántos disparos antes del descanso largo
- Alineación a :00 / :30
- Pausa de almuerzo: hora y duración (por defecto 12:30 durante 2 horas)
- Horario sabatino (cierra a las 12:30)
- Sonido al terminar (campana zen, pitido, suave)
- Notificaciones del sistema
- Frase del día (on/off)
- Tema visual (claro, oscuro, sepia/papel)

---

## Tus datos

- Todo se guarda **localmente en tu navegador**. No se envía a ningún servidor.
- Si quieres respaldar o mover a otra máquina: pestaña **Estadísticas** > **Exportar**.
- Para restaurar: **Importar** y selecciona el archivo JSON exportado.

---

## Problemas conocidos

- Si borras el caché del navegador o el sitio, perderás los datos. **Exporta** periódicamente.
- En `file://` el service worker puede no registrarse (no es problema; la app funciona igual mientras la pestaña está abierta).
- Las notificaciones de sistema requieren que las permitas la primera vez.

---

## Cambios respecto a la versión inicial (Lanzer Pomodoro v1)

- Renombrada a **LZR Focus**
- Pantalla matutina con bienvenida, pendientes y meta
- Notas (nueva pestaña)
- Ultra Focus (antes "no interrumpir")
- Botón de pánico
- Confirmación al saltar/reiniciar si pasaste la mitad
- Racha diaria, vista semanal, historial de tareas
- Frase del día (creativos del oficio)
- Cierre semanal los lunes
- Sábado cierra 12:30, domingo apagado
- 3 temas (claro, oscuro, sepia/papel)
- Modo compacto flotante
- Exportar/importar JSON
- Atajos de teclado

Disfruta. Dispara.
