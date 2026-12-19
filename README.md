# Mis Citas Médicas 💙

Aplicación web para ayudar a un **adulto mayor** a organizar sus citas médicas,
medicamentos y contactos de familia. Diseñada con accesibilidad como prioridad:
letras grandes (20–26 px), botones de mínimo 60 px, alto contraste, lenguaje
sencillo y navegación simple.

Construida con **React + TypeScript + Vite + Tailwind CSS + iconos Lucide**,
empaquetada en **un solo archivo HTML** (`docs/index.html`) lista para servirse
como sitio estático.

## Funciones

- **Pantalla principal**: saludo, fecha y hora en vivo, próxima cita, calendario
  del mes, resumen de próximas citas y 4 accesos grandes.
- **Citas médicas**: agregar, editar, eliminar (con confirmación), confirmar y
  marcar como realizada; filtros Próximas / Anteriores / Todas; campos de médico,
  especialidad, hospital, dirección, teléfono, notas, transporte y acompañante.
- **Calendario** con vistas de día, semana y mes; estados por color + ícono +
  texto (pendiente, confirmada, realizada, cancelada).
- **Recordatorios visuales** (hoy / mañana / en N días) con anticipación
  configurable; avisos reales del navegador (con permiso, mientras la página
  esté abierta). Nada se presenta como enviado si no lo está.
- **Alarmas reales en el teléfono o tablet**: cada cita y cada medicamento
  generan un archivo de calendario (.ics) con alarmas incluidas. Al abrirlo en
  Android o iPhone y tocar «Agregar», el calendario del dispositivo avisa aunque
  la página esté cerrada (citas: 1 día y 1 hora antes; medicamentos: alarma
  diaria en cada horario).
- **Avisar a un familiar**: el botón «Avisar a un familiar» / «Compartir con un
  familiar» abre la ventana nativa de compartir del teléfono para enviar el
  mismo archivo de calendario por WhatsApp, correo o SMS; al abrirlo, la alarma
  también suena en el dispositivo del familiar. Si el navegador no puede
  compartir archivos, el archivo se descarga para enviarlo manualmente.
- **Medicamentos**: lista organizativa (sin recomendaciones médicas).
- **Familia**: botones de llamada (`tel:`) y WhatsApp (`wa.me`), y botón
  destacado **"NECESITO AYUDA"**.
- **Modo familiar** con PIN (demo: `1234`, cámbielo en el panel): estadísticas,
  historial, ajustes y respaldo/restauración de datos en archivo JSON.

## Uso rápido (sin instalar nada)

Abra `docs/index.html` en cualquier navegador moderno, o visite el sitio
publicado con GitHub Pages (ver abajo).

## Desarrollo

```bash
bun install        # o npm install
bun run dev        # desarrollo en http://localhost:5173
bun run build      # compila; dist/index.html queda autocontenido
```

## Pruebas funcionales

`pruebas/test-asistente.py` verifica 43 flujos con Playwright (agregar, editar,
confirmar, eliminar, persistencia, medicamentos, contactos, PIN, calendario,
tamaño de letra). Requiere servir el HTML compilado:

```bash
python3 -m http.server 8722 --directory docs &
uv run --with playwright python pruebas/test-asistente.py   # ajuste BASE a :8722/index.html
```

## Publicación en GitHub Pages

En el repositorio de GitHub: **Settings → Pages → Source: "Deploy from a
branch" → Branch: `main`, carpeta `/docs` → Save**. En unos minutos el sitio
queda en `https://<usuario>.github.io/<repo>/`.

## Limitaciones del prototipo

- Los datos se guardan **solo en el navegador de cada dispositivo**
  (localStorage); no se sincronizan entre dispositivos. Use el respaldo JSON
  del panel familiar para moverlos.
- El PIN del modo familiar es una barrera de demostración, **no seguridad
  real**. Para producción se necesita backend con autenticación y cifrado.
- Los recordatorios automáticos por WhatsApp/correo requieren una integración
  autorizada con un servicio de mensajería; hoy el mensaje se prepara y lo
  envía usted manualmente.

---

Hecho con cariño para cuidar a quienes nos cuidaron. ❤️
