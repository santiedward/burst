# Burst

Pomodoro de foco profundo con tareas, notas y ritual diario. Diseñado para creativos que pelean con la procrastinación.

**[→ Abrir la app](https://santiedward.github.io/burst)**

---

## Qué es

Burst es una PWA (Progressive Web App) que funciona directamente en el navegador — sin instalación de dependencias, sin backend, sin suscripciones. Todos los datos se guardan localmente en tu dispositivo.

Un **disparo** = un ciclo de foco. Los disparos son ráfagas cortas de concentración total.

## Funcionalidades

- **Pantalla matutina** — cada día nuevo te muestra pendientes de ayer, te deja agregar tareas y fijar tu meta de disparos
- **Tareas arrastradas automáticamente** — los pendientes del día anterior pasan solos al siguiente
- **Notas tipo Keep** — con colores, búsqueda y conversión de nota a tarea
- **Ultra Focus** — pantalla limpia, sin distracciones. Solo el contador y tu tarea
- **Modo compacto flotante** — widget en la esquina inferior derecha mientras trabajas en otras apps
- **Botón de pánico** — pausa el disparo correctamente si llega algo urgente, sin romper la racha
- **Cierre semanal los lunes** — resumen de cómo te fue la semana pasada
- **Horario sabatino** — sábado cierra a las 12:30, domingo apagado
- **Frase del día** — citas de creativos del oficio (Ogilvy, Vignelli, Paula Scher, Rams, Jobs, Ive, Eames…)
- **3 temas**: claro, oscuro, sepia/papel
- **Exportar / importar** datos en JSON
- **Funciona offline** una vez instalada
- **Atajos de teclado**

## Atajos

| Tecla | Acción |
|---|---|
| `Espacio` | Iniciar / Pausar / Continuar |
| `R` | Reiniciar el ciclo |
| `S` | Saltar fase actual |
| `T` | Ir a Tareas y agregar nueva |
| `C` | Entrar/salir modo compacto |
| `U` | Entrar/salir Ultra Focus |
| `Esc` | Salir de Ultra Focus / Cerrar modales |

## Instalación como app de escritorio (Windows)

1. Abre `index.html` en Chrome o Edge  
   — o sirve la carpeta con `python -m http.server 8000` y abre `http://localhost:8000`
2. En la barra de direcciones aparece el icono "Instalar" (monitor con flecha)
3. Clic en **Instalar** → tienes Burst como app de escritorio con su propio icono

## Tecnología

- HTML / CSS / JavaScript vanilla — sin frameworks, sin dependencias
- Service Worker para funcionamiento offline
- Web App Manifest para instalación como PWA
- `localStorage` para persistencia local de datos

## Datos y privacidad

Todo se guarda **localmente en tu navegador**. No se envía nada a ningún servidor. Para respaldar: pestaña **Estadísticas → Exportar**.

---

*Dispara.*
