const MAKE_WEBHOOK_URL =
  import.meta.env.VITE_MAKE_WEBHOOK_URL ||
  'https://hook.us2.make.com/b87jnhk99qm05xvvpk16l27hxyarpksn';

async function enviarCitaAMake({
  nombre,
  telefono,
  correo,
  modelo,
  numeroPlaca,
  vin,
  tipoServicio,
  fechaDia,
  fechaHora,
  requiereValet,
  comentariosAdicionales,
  testMode = false,
}) {
  try {
    const res = await fetch(MAKE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test_mode: Boolean(testMode),
        sucursal: 'toyota_cuautitlan',
        nombre: String(nombre || '').trim(),
        telefono: String(telefono || '').trim(),
        correo: String(correo || '').trim(),
        modelo: String(modelo || '').trim(),
        numero_placa: String(numeroPlaca || '').trim().toUpperCase(),
        vin: String(vin || '').trim().toUpperCase(),
        tipo_servicio: String(tipoServicio || '').trim(),
        fecha_cita: String(fechaDia || '').trim(),
        horario_deseado: fechaHora ? `${fechaHora} hrs` : '',
        requiere_valet: Boolean(requiereValet),
        comentarios_adicionales: String(comentariosAdicionales || '').trim(),
      }),
    });
    if (!res.ok) {
      console.error('Make respondió con estado:', res.status);
    }
  } catch (err) {
    console.error('Error al enviar cita a Make:', err);
  }
}
