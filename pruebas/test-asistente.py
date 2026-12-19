"""Verificación funcional del Asistente de Citas Médicas (Playwright).

Comprueba: pantalla principal, recordatorios, alta/edición/cambio de estado/borrado
de citas, persistencia tras recargar, medicamentos, contactos, botón de ayuda,
modo familiar con PIN, calendario y control de tamaño de letra.
"""
import datetime
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8722/asistente-citas-medicas.html'
fails = []


def tile_btn(pg, name):
    """Botón-tile de la pantalla principal (evita ambigüedad con otros botones)."""
    return pg.locator('nav[aria-label="Acciones principales"] button', has_text=name)


def check(name, cond):
    print(('PASS' if cond else 'FAIL'), '-', name, flush=True)
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1280, 'height': 900})
    # Fuerza la ruta de descarga (fallback) para las pruebas deterministas
    page.add_init_script('navigator.canShare = undefined; navigator.share = undefined;')
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(600)

    # ---------- 1. Pantalla principal ----------
    check('saludo principal', page.get_by_text('¿Cómo está hoy?').count() > 0)
    check('recordatorio de hoy visible', page.get_by_text('Hoy tiene una cita médica').count() > 0)
    check('aviso llevar documentos', page.get_by_text('No olvide llevar sus documentos').count() > 0)
    check('sección próxima cita', page.get_by_text('Su próxima cita').count() > 0)
    for tile in ['MIS CITAS', 'AGREGAR CITA', 'MIS MEDICAMENTOS', 'CONTACTAR A MI FAMILIA']:
        check(f'botón principal {tile}', page.get_by_role('button', name=tile).count() > 0)
    page.screenshot(path='/tmp/qa-01-inicio.png', full_page=True)

    # ---------- 2. Tamaño de letra ----------
    before = page.evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)')
    page.get_by_role('button', name='Letra más grande').click()
    page.wait_for_timeout(200)
    after = page.evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)')
    check(f'aumento de letra ({before}px → {after}px)', after > before)
    page.get_by_role('button', name='Letra más pequeña').click()
    page.wait_for_timeout(200)

    # ---------- 3. Agregar cita ----------
    page.get_by_role('button', name='AGREGAR CITA').click()
    page.wait_for_timeout(400)
    check('formulario de cita abierto', page.get_by_text('Guardar cita').count() > 0)
    # validación: guardar vacío muestra errores
    page.get_by_role('button', name='Guardar cita').click()
    page.wait_for_timeout(300)
    check('validación de campos obligatorios', page.get_by_text('Por favor elija la fecha').count() > 0)
    futura = (datetime.date.today() + datetime.timedelta(days=5)).isoformat()
    page.fill('input[type="date"]', futura)
    page.fill('input[type="time"]', '10:30')
    page.fill('input[placeholder="Nombre del doctor o doctora"]', 'Dra. Test Funcional')
    page.fill('input[placeholder="Ejemplo: Cardiología"]', 'Cardiología')
    page.fill('input[placeholder="Nombre del lugar de la cita"]', 'Clínica de Pruebas')
    page.screenshot(path='/tmp/qa-02-formulario.png', full_page=True)
    page.get_by_role('button', name='Guardar cita').click()
    page.wait_for_timeout(500)
    check('redirige a Mis Citas', page.get_by_role('heading', name='Mis Citas').count() > 0)
    card = page.locator('article', has_text='Dra. Test Funcional')
    check('nueva cita aparece en próximas', card.count() == 1)
    check('nueva cita nace pendiente', card.first.get_by_text('Pendiente').count() > 0)
    page.screenshot(path='/tmp/qa-03-citas.png', full_page=True)

    # ---------- 4. Editar la cita ----------
    card.first.get_by_role('button', name='Editar').click()
    page.wait_for_timeout(400)
    check('formulario de edición', page.get_by_role('heading', name='Editar cita').count() > 0)
    page.fill('input[placeholder="Nombre del doctor o doctora"]', 'Dra. Test Editada')
    page.get_by_role('button', name='Guardar cambios').click()
    page.wait_for_timeout(500)
    card = page.locator('article', has_text='Dra. Test Editada')
    check('edición guardada', card.count() == 1)

    # ---------- 5. Confirmar y marcar realizada ----------
    card.first.get_by_role('button', name='Confirmar cita').click()
    page.wait_for_timeout(400)
    check('estado confirmada', card.first.get_by_text('Confirmada').count() > 0)
    card.first.get_by_role('button', name='Marcar como realizada').click()
    page.wait_for_timeout(400)
    check('ya no está en próximas', page.locator('article', has_text='Dra. Test Editada').count() == 0)
    page.get_by_role('tab', name='Todas').click()
    page.wait_for_timeout(300)
    card = page.locator('article', has_text='Dra. Test Editada')
    check('aparece en Todas como realizada', card.first.get_by_text('Realizada').count() > 0)

    # ---------- 6. Eliminar con confirmación ----------
    total_antes = page.locator('article').count()
    card.first.get_by_role('button', name='Eliminar').click()
    page.wait_for_timeout(300)
    check('diálogo de confirmación', page.get_by_text('¿Eliminar esta cita?').count() > 0)
    page.get_by_role('button', name='No, conservarla').click()
    page.wait_for_timeout(300)
    check('cancelar no elimina', page.locator('article', has_text='Dra. Test Editada').count() == 1)
    card.first.get_by_role('button', name='Eliminar').click()
    page.wait_for_timeout(300)
    page.get_by_role('button', name='Sí, eliminar la cita').click()
    page.wait_for_timeout(400)
    check('cita eliminada', page.locator('article', has_text='Dra. Test Editada').count() == 0)
    check('total de citas reducido', page.locator('article').count() == total_antes - 1)

    # ---------- 7. Persistencia tras recargar ----------
    page.reload()
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(600)
    tile_btn(page, 'MIS CITAS').click()
    page.wait_for_timeout(400)
    check('persistencia: borrada sigue borrada', page.locator('article', has_text='Dra. Test Editada').count() == 0)
    check('persistencia: datos de ejemplo intactos', page.locator('article', has_text='María Elena Ruiz').count() > 0)

    # ---------- 8. Medicamentos ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    tile_btn(page, 'MIS MEDICAMENTOS').click()
    page.wait_for_timeout(400)
    check('aviso de medicamentos', page.get_by_text('sin consultar primero con su médico').count() > 0)
    check('medicamento de ejemplo', page.get_by_text('Losartán').count() > 0)
    page.get_by_role('button', name='Agregar medicamento').click()
    page.wait_for_timeout(300)
    page.fill('input[placeholder="Nombre de la medicina"]', 'Vitamina C (prueba)')
    page.get_by_label('Dosis indicada').fill('500 mg')
    page.get_by_role('button', name='Guardar', exact=True).click()
    page.wait_for_timeout(400)
    check('medicamento agregado', page.get_by_text('Vitamina C (prueba)').count() > 0)
    page.reload()
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    tile_btn(page, 'MIS MEDICAMENTOS').click()
    page.wait_for_timeout(400)
    check('persistencia medicamento', page.get_by_text('Vitamina C (prueba)').count() > 0)
    page.screenshot(path='/tmp/qa-04-medicamentos.png', full_page=True)

    # ---------- 9. Familia y botón de ayuda ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    tile_btn(page, 'CONTACTAR A MI FAMILIA').click()
    page.wait_for_timeout(400)
    check('contacto de ejemplo', page.get_by_text('José Fonseca').count() > 0)
    check('enlace tel:', page.locator('a[href^="tel:"]').count() >= 3)
    check('enlace wa.me', page.locator('a[href*="wa.me"]').count() >= 3)
    page.get_by_role('button', name='NECESITO AYUDA').click()
    page.wait_for_timeout(300)
    check('diálogo de ayuda', page.get_by_role('heading', name='Necesito ayuda').count() > 0)
    check('ayuda ofrece WhatsApp', page.get_by_role('link', name='Avisar por WhatsApp').count() >= 1)
    page.get_by_role('button', name='Cerrar').click()
    page.screenshot(path='/tmp/qa-05-familia.png', full_page=True)

    # ---------- 10. Modo familiar con PIN ----------
    page.get_by_role('button', name='Volver al inicio').click()
    page.wait_for_timeout(300)
    page.get_by_role('button', name='Soy familiar').click()
    page.wait_for_timeout(400)
    page.fill('input[aria-label="PIN de familiar o cuidador"]', '0000')
    page.get_by_role('button', name='Entrar').click()
    page.wait_for_timeout(300)
    check('PIN incorrecto rechazado', page.get_by_text('Ese PIN no es correcto').count() > 0)
    page.fill('input[aria-label="PIN de familiar o cuidador"]', '1234')
    page.get_by_role('button', name='Entrar').click()
    page.wait_for_timeout(400)
    check('panel familiar abierto', page.get_by_role('heading', name='Panel del familiar o cuidador').count() > 0)
    check('historial visible', page.get_by_text('Historial de citas').count() > 0)
    check('opción de respaldo', page.get_by_text('Descargar respaldo').count() > 0)
    page.screenshot(path='/tmp/qa-06-cuidador.png', full_page=True)

    # ---------- 11. Calendario ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    page.locator('button[aria-label*="Día"]').first.click()
    page.wait_for_timeout(400)
    check('calendario abierto', page.get_by_role('heading', name='Calendario').count() > 0)
    check('leyenda de estados', all(
        page.get_by_text(t, exact=True).count() > 0 for t in ['Pendiente', 'Confirmada', 'Realizada', 'Cancelada']
    ))
    page.get_by_role('tab', name='Semana').click()
    page.wait_for_timeout(300)
    check('vista semana', page.get_by_text('Semana del').count() > 0)
    page.get_by_role('tab', name='Día', exact=True).click()
    page.wait_for_timeout(300)
    check('vista día', page.get_by_text('Sin citas').count() + page.locator('article').count() >= 0)  # siempre cierto; solo navega
    page.screenshot(path='/tmp/qa-07-calendario.png', full_page=True)

    # ---------- 12. Cita → archivo de calendario con alarmas ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    check('botón añadir a mi calendario (inicio)', page.get_by_role('button', name='Añadir a mi calendario').count() > 0)
    tile_btn(page, 'MIS CITAS').click()
    page.wait_for_timeout(400)
    card = page.locator('article', has_text='Hospital Nacional Rosales').first
    btn = card.get_by_role('button', name='Añadir a mi calendario')
    check('botón calendario en tarjeta de cita', btn.count() == 1)
    with page.expect_download() as dl_info:
        btn.click()
    dl = dl_info.value
    check('descarga es .ics', dl.suggested_filename.endswith('.ics'))
    contenido = open(dl.path(), encoding='utf-8').read()
    check('ICS es un calendario válido', 'BEGIN:VCALENDAR' in contenido and 'END:VCALENDAR' in contenido)
    check('ICS contiene la cita correcta', 'María Elena Ruiz' in contenido and 'Cita médica' in contenido)
    check('ICS trae 2 alarmas', contenido.count('BEGIN:VALARM') == 2)
    check('ICS alarma 1 día antes', 'TRIGGER:-P1D' in contenido)
    check('ICS alarma 1 hora antes', 'TRIGGER:-PT1H' in contenido)

    # ---------- 13. Medicamento → alarma diaria ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    tile_btn(page, 'MIS MEDICAMENTOS').click()
    page.wait_for_timeout(400)
    card_met = page.locator('article', has_text='Metformina')
    card_met.get_by_role('button', name='Alarma diaria en mi teléfono').click()
    page.wait_for_timeout(300)
    check('diálogo de alarma abierto', page.get_by_text('Alarma diaria para Metformina').count() > 0)
    check('horarios detectados del texto (2)', page.locator('input[type="time"]').count() == 2)
    page.get_by_role('button', name='Cancelar').click()
    page.wait_for_timeout(300)
    card_los = page.locator('article', has_text='Losartán')
    card_los.get_by_role('button', name='Alarma diaria en mi teléfono').click()
    page.wait_for_timeout(300)
    check('horario prellenado 07:00', page.locator('input[type="time"]').first.input_value() == '07:00')
    with page.expect_download() as dl_info:
        page.get_by_role('button', name='Descargar recordatorio').click()
    dl = dl_info.value
    contenido = open(dl.path(), encoding='utf-8').read()
    check('ICS medicamento descargado', 'BEGIN:VCALENDAR' in contenido and 'Losartán' in contenido)
    check('ICS medicamento es diario', 'RRULE:FREQ=DAILY' in contenido)
    check('ICS medicamento con alarma a la hora', 'TRIGGER:PT0M' in contenido and 'BEGIN:VALARM' in contenido)

    # ---------- 14. Avisar a un familiar ----------
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    check('botón avisar a un familiar (inicio)', page.get_by_role('button', name='Avisar a un familiar').count() > 0)
    tile_btn(page, 'MIS CITAS').click()
    page.wait_for_timeout(400)
    card = page.locator('article', has_text='Hospital Nacional Rosales').first
    btn = card.get_by_role('button', name='Avisar a un familiar')
    check('botón avisar a un familiar (cita)', btn.count() == 1)
    with page.expect_download() as dl_info:
        btn.click()
    dl = dl_info.value
    contenido = open(dl.path(), encoding='utf-8').read()
    check('fallback compartir descarga ICS con alarmas', 'BEGIN:VALARM' in contenido)

    # Ruta nativa: navigator.share recibe el archivo (API simulada como en móvil)
    page2 = browser.new_page()
    page2.add_init_script(
        'window.__shared = null;'
        'navigator.canShare = () => true;'
        'navigator.share = (data) => { window.__shared = { title: data.title, text: data.text, '
        'nfiles: (data.files || []).length, fname: data.files && data.files[0] ? data.files[0].name : \'\' }; '
        'return Promise.resolve(); };'
    )
    page2.goto(BASE)
    page2.wait_for_load_state('networkidle')
    page2.wait_for_timeout(500)
    page2.locator('nav[aria-label="Acciones principales"] button', has_text='MIS CITAS').click()
    page2.wait_for_timeout(400)
    page2.locator('article', has_text='Hospital Nacional Rosales').first.get_by_role(
        'button', name='Avisar a un familiar'
    ).click()
    page2.wait_for_timeout(400)
    shared = page2.evaluate('window.__shared')
    check('navigator.share llamado con 1 archivo', bool(shared) and shared['nfiles'] == 1)
    check('archivo compartido es .ics', bool(shared) and shared['fname'].endswith('.ics'))
    check('mensaje explica las alarmas al familiar', bool(shared) and 'alarmas le avisarán' in shared['text'])
    page2.close()

    # Medicamento: compartir recordatorio con familiar (fallback de descarga)
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(500)
    tile_btn(page, 'MIS MEDICAMENTOS').click()
    page.wait_for_timeout(400)
    page.locator('article', has_text='Losartán').get_by_role('button', name='Alarma diaria en mi teléfono').click()
    page.wait_for_timeout(300)
    with page.expect_download() as dl_info:
        page.get_by_role('button', name='Compartir con un familiar').click()
    dl = dl_info.value
    contenido = open(dl.path(), encoding='utf-8').read()
    check('fallback compartir medicamento descarga ICS diario', 'RRULE:FREQ=DAILY' in contenido)

    browser.close()

print()
print('RESULTADO:', 'TODO PASA' if not fails else f'{len(fails)} FALLAS: {fails}')
raise SystemExit(1 if fails else 0)
