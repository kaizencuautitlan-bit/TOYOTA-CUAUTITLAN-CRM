import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  LayoutDashboard,
  Calendar,
  QrCode,
  MessageSquare,
  Users,
  UserCheck,
  Workflow,
  FileText,
  Shield,
  Download,
  Send,
  Plus,
  Search,
  Lock,
  LogOut,
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Clock,
  Folder,
  FolderOpen,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://kfspfziawwwzlqfsvpep.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_O8dWIEqgtNt3uSO_964wkg_-3AaUdgV';

const MAKE_WEBHOOK_URL =
  import.meta.env.VITE_MAKE_WEBHOOK_URL ||
  'https://hook.us2.make.com/b87jnhk99qm05xvvpk16l27hxyarpksn';

const WHATSAPP_META_NUMERO =
  import.meta.env.VITE_WHATSAPP_META_NUMBER || '+52 55 8920 4400';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const LOGO_URL = '/CUAUTITLAN.png';

const PERFILES_DISPONIBLES = [
  'CITAS',
  'COORDINADOR DE CITAS',
  'GERENCIA',
  'ADMINISTRATIVO',
];

const AGENTES_CITAS_INFO = [
  { nombre: 'Adriana Lopez', rol: 'Coordinadora de Citas' },
  { nombre: 'Mariana Mata', rol: 'Asesor de Citas' },
  { nombre: 'Angel Ramos', rol: 'Asesor de Citas' },
  { nombre: 'Andrea Duran', rol: 'Asesor de Citas' },
];

const AGENTES_CITAS = AGENTES_CITAS_INFO.map((a) => a.nombre);

const HORARIOS_SERVICIO = (() => {
  const lista = [];
  for (let h = 7; h <= 17; h++) {
    const hh = String(h).padStart(2, '0');
    lista.push(`${hh}:00`);
    if (h < 17) lista.push(`${hh}:30`);
  }
  return lista;
})();

const ESTADOS_RECEPCION = [
  'Pendiente',
  'En recepción',
  'Recepción',
  'Llegó tarde',
  'No show',
  'Sin cita',
];

const MENU_LATERAL = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'agenda', label: 'Agenda de Citas', icon: Calendar, badgeTipo: 'citas' },
  {
    id: 'recepcion',
    label: 'Recepción QR/Sin cita',
    icon: QrCode,
    badgeTexto: 'Express',
  },
  { id: 'inbox', label: 'Inbox Omnicanal', icon: MessageSquare, badgeTipo: 'inbox' },
  { id: 'expedientes', label: 'Expediente Clientes', icon: Users },
  { id: 'agentes', label: 'Agentes de Citas', icon: UserCheck },
  { id: 'webhooks', label: 'n8n & Webhooks', icon: Workflow },
  { id: 'plantillas', label: 'Plantillas Mensajes', icon: FileText },
  { id: 'bitacora', label: 'Bitácora & Seguridad', icon: Shield },
  { id: 'reportes', label: 'Reportes & Exportar', icon: Download },
];

function obtenerPermisosPorPerfil(perfil) {
  if (perfil === 'ADMINISTRATIVO') {
    return {
      accesoTotal: true,
      modulosPermitidos: MENU_LATERAL.map((m) => m.id),
      puedeCambiarEstado: true,
      puedeBorrarCita: true,
      puedeExportar: true,
    };
  }
  if (perfil === 'GERENCIA') {
    return {
      accesoTotal: false,
      modulosPermitidos: ['dashboard', 'agenda', 'expedientes', 'reportes'],
      puedeCambiarEstado: false,
      puedeBorrarCita: false,
      puedeExportar: true,
    };
  }
  if (perfil === 'COORDINADOR DE CITAS') {
    return {
      accesoTotal: false,
      modulosPermitidos: [
        'dashboard',
        'agenda',
        'recepcion',
        'inbox',
        'expedientes',
        'agentes',
      ],
      puedeCambiarEstado: true,
      puedeBorrarCita: false,
      puedeExportar: false,
    };
  }
  return {
    accesoTotal: false,
    modulosPermitidos: ['agenda', 'recepcion', 'inbox', 'expedientes'],
    puedeCambiarEstado: true,
    puedeBorrarCita: false,
    puedeExportar: false,
  };
}

function normalizarTelefonoMX(tel) {
  const digitos = String(tel || '').replace(/\D/g, '');
  if (digitos.length === 10) return `52${digitos}`;
  if (digitos.length === 13 && digitos.startsWith('521')) {
    return `52${digitos.slice(3)}`;
  }
  return digitos;
}

function obtenerFechaHoraLocal(isoString) {
  if (!isoString) return null;
  const f = new Date(isoString);
  if (Number.isNaN(f.getTime())) return null;
  const yyyy = f.getFullYear();
  const mm = String(f.getMonth() + 1).padStart(2, '0');
  const dd = String(f.getDate()).padStart(2, '0');
  const hh = String(f.getHours()).padStart(2, '0');
  const min = String(f.getMinutes()).padStart(2, '0');
  return { fecha: `${yyyy}-${mm}-${dd}`, hora: `${hh}:${min}` };
}

function extraerAnioModelo(modelo) {
  const match = String(modelo || '').match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : 'N/E';
}

function calcularProximoServicio(fechaIso) {
  if (!fechaIso) return null;
  const ultima = new Date(fechaIso);
  if (Number.isNaN(ultima.getTime())) return null;
  const proxima = new Date(ultima);
  proxima.setMonth(proxima.getMonth() + 6);
  const diffDias = Math.ceil((proxima.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return {
    fechaTexto: proxima.toLocaleDateString('es-MX', { dateStyle: 'medium' }),
    vencido: diffDias <= 0,
    diasRestantes: diffDias,
  };
}

function calcularVentana24h(mensajes) {
  const ultimoEntrante = [...(mensajes || [])]
    .reverse()
    .find((m) => m.direccion === 'entrante');

  if (!ultimoEntrante?.created_at) {
    return { abierta: false, texto: 'Sin respuesta previa · Requiere plantilla' };
  }

  const msTranscurridos = Date.now() - new Date(ultimoEntrante.created_at).getTime();
  const ms24h = 24 * 60 * 60 * 1000;
  const msRestantes = ms24h - msTranscurridos;

  if (msRestantes <= 0) {
    return { abierta: false, texto: 'Ventana 24h cerrada · Requiere plantilla' };
  }

  const horas = Math.floor(msRestantes / (60 * 60 * 1000));
  const minutos = Math.floor((msRestantes % (60 * 60 * 1000)) / (60 * 1000));
  return {
    abierta: true,
    texto: `Chat libre abierto (${horas}h ${minutos}m restantes)`,
  };
}

function estaEnPeriodo(fechaIso, periodo) {
  if (!fechaIso) return false;
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return false;
  const ahora = new Date();

  const inicioDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const finDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59, 999);

  if (periodo === 'diario') {
    return fecha >= inicioDia && fecha <= finDia;
  }
  if (periodo === 'semanal') {
    const diaSemana = (ahora.getDay() + 6) % 7;
    const inicioSemana = new Date(inicioDia);
    inicioSemana.setDate(inicioDia.getDate() - diaSemana);
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(inicioSemana.getDate() + 6);
    finSemana.setHours(23, 59, 59, 999);
    return fecha >= inicioSemana && fecha <= finSemana;
  }
  if (periodo === 'mensual') {
    return (
      fecha.getFullYear() === ahora.getFullYear() &&
      fecha.getMonth() === ahora.getMonth()
    );
  }
  return fecha.getFullYear() === ahora.getFullYear();
}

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
  agenteCitas,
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
        agente_citas: String(agenteCitas || '').trim(),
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

export default function App() {
  const [sesionValidada, setSesionValidada] = useState(false);
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const [correoLogin, setCorreoLogin] = useState('');
  const [passwordLogin, setPasswordLogin] = useState('');
  const [perfilSeleccionado, setPerfilSeleccionado] = useState('ADMINISTRATIVO');
  const [perfilActivo, setPerfilActivo] = useState('');
  const [correoActivo, setCorreoActivo] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [iniciandoSesion, setIniciandoSesion] = useState(false);

  const [seccionActiva, setSeccionActiva] = useState('dashboard');
  const [periodoReporte, setPeriodoReporte] = useState('diario');
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [avisoOk, setAvisoOk] = useState('');
  const [busquedaExpediente, setBusquedaExpediente] = useState('');
  const [carpetaAbiertaKey, setCarpetaAbiertaKey] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  const [clienteNombre, setClienteNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [modelo, setModelo] = useState('');
  const [placa, setPlaca] = useState('');
  const [vin, setVin] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Mantenimiento');
  const [agenteCitas, setAgenteCitas] = useState(AGENTES_CITAS[0]);
  const [fechaDia, setFechaDia] = useState(() => {
    const hoy = new Date();
    hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
    return hoy.toISOString().slice(0, 10);
  });
  const [fechaHora, setFechaHora] = useState('07:00');
  const [requiereValet, setRequiereValet] = useState(false);
  const [notas, setNotas] = useState('');
  const [guardandoCita, setGuardandoCita] = useState(false);
  const [citaActualQR, setCitaActualQR] = useState(null);

  const [escanerActivo, setEscanerActivo] = useState(false);
  const [codigoManual, setCodigoManual] = useState('');
  const [citaEncontrada, setCitaEncontrada] = useState(null);
  const [walkInNombre, setWalkInNombre] = useState('');
  const [walkInTelefono, setWalkInTelefono] = useState('');
  const [walkInCorreo, setWalkInCorreo] = useState('');
  const [walkInModelo, setWalkInModelo] = useState('');
  const [walkInServicio, setWalkInServicio] = useState('Mantenimiento');
  const [guardandoWalkIn, setGuardandoWalkIn] = useState(false);

  const [mensajesInbox, setMensajesInbox] = useState([]);
  const [chatActivo, setChatActivo] = useState('');
  const [telefonoDestino, setTelefonoDestino] = useState('');
  const [busquedaInbox, setBusquedaInbox] = useState('');
  const [mensajeNuevo, setMensajeNuevo] = useState('');
  const [modoEnvio, setModoEnvio] = useState('template');
  const [paramsPlantilla, setParamsPlantilla] = useState('');
  const [enviandoMensaje, setEnviandoMensaje] = useState(false);

  const [bitacora, setBitacora] = useState([]);

  const qrCanvasRef = useRef(null);
  const scannerInstanceRef = useRef(null);
  const finMensajesRef = useRef(null);

  const permisos = useMemo(
    () => obtenerPermisosPorPerfil(perfilActivo),
    [perfilActivo]
  );

  // Horarios ya apartados para la fecha seleccionada (excluye registros "Sin cita")
  const horariosOcupadosFecha = useMemo(() => {
    const ocupados = new Set();
    citas.forEach((c) => {
      if (c.estado === 'Sin cita') return;
      const parsed = obtenerFechaHoraLocal(c.fecha_cita);
      if (parsed && parsed.fecha === fechaDia) {
        ocupados.add(parsed.hora);
      }
    });
    return ocupados;
  }, [citas, fechaDia]);

  const horariosDisponibles = useMemo(
    () => HORARIOS_SERVICIO.filter((h) => !horariosOcupadosFecha.has(h)),
    [horariosOcupadosFecha]
  );

  // Si el horario seleccionado ya se apartó o cambió la fecha, selecciona el primero libre
  useEffect(() => {
    if (horariosDisponibles.length === 0) {
      setFechaHora('');
    } else if (!horariosDisponibles.includes(fechaHora)) {
      setFechaHora(horariosDisponibles[0]);
    }
  }, [horariosDisponibles, fechaHora]);

  const registrarBitacora = (accion) => {
    const hora = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setBitacora((prev) => [
      { id: Date.now(), hora, usuario: correoActivo || perfilActivo, accion },
      ...prev,
    ]);
  };

  const mostrarAviso = (texto) => {
    setAvisoOk(texto);
    setTimeout(() => setAvisoOk(''), 4000);
  };

  useEffect(() => {
    const comprobarSesion = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data?.session?.user;
        if (user) {
          const { data: perfilRow } = await supabase
            .from('perfiles')
            .select('perfil, correo')
            .eq('id', user.id)
            .single();

          if (perfilRow?.perfil) {
            const p = perfilRow.perfil.toUpperCase();
            setPerfilActivo(p);
            setCorreoActivo(perfilRow.correo || user.email || '');
            setSesionValidada(true);
          }
        }
      } finally {
        setVerificandoSesion(false);
      }
    };

    comprobarSesion();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    setIniciandoSesion(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: correoLogin.trim(),
          password: passwordLogin,
        });

      if (authError || !authData?.user) {
        throw new Error('Correo o contraseña incorrectos.');
      }

      const { data: perfilData, error: perfilError } = await supabase
        .from('perfiles')
        .select('perfil, correo')
        .eq('id', authData.user.id)
        .single();

      if (perfilError || !perfilData?.perfil) {
        await supabase.auth.signOut();
        throw new Error(
          'Tu usuario aún no tiene un perfil asignado en la tabla perfiles.'
        );
      }

      const perfilReal = String(perfilData.perfil).trim().toUpperCase();
      const perfilElegido = String(perfilSeleccionado).trim().toUpperCase();

      if (perfilReal !== perfilElegido) {
        await supabase.auth.signOut();
        throw new Error(
          `Acceso denegado: el perfil "${perfilElegido}" no pertenece a este usuario.`
        );
      }

      setPerfilActivo(perfilReal);
      setCorreoActivo(perfilData.correo || authData.user.email || '');
      setSesionValidada(true);
      setPasswordLogin('');
      registrarBitacora(`Inicio de sesión con perfil ${perfilReal}`);
      mostrarAviso(`Sesión iniciada · Perfil: ${perfilReal}`);
    } catch (err) {
      setErrorLogin(err?.message || 'No se pudo iniciar sesión.');
    } finally {
      setIniciandoSesion(false);
    }
  };

  const handleCerrarSesion = async () => {
    setEscanerActivo(false);
    await supabase.auth.signOut();
    setSesionValidada(false);
    setPerfilActivo('');
    setCorreoActivo('');
    setErrorLogin('');
  };

  const cargarCitas = async () => {
    setCargando(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase
        .from('citas')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCitas(data || []);
    } catch (err) {
      setErrorMsg(
        err?.message || 'No se pudieron cargar las citas desde Supabase.'
      );
    } finally {
      setCargando(false);
    }
  };

  const cargarMensajesInbox = async () => {
    const { data, error } = await supabase
      .from('mensajes_whatsapp')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMensajesInbox(data);
    }
  };

  useEffect(() => {
    if (!sesionValidada) return;
    cargarCitas();
    cargarMensajesInbox();

    const canalCitas = supabase
      .channel('canal-citas-crm-tc')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'citas' },
        () => {
          cargarCitas();
        }
      )
      .subscribe();

    const canalInbox = supabase
      .channel('canal-whatsapp-inbox-tc')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mensajes_whatsapp' },
        () => {
          cargarMensajesInbox();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canalCitas);
      supabase.removeChannel(canalInbox);
    };
  }, [sesionValidada]);

  useEffect(() => {
    if (seccionActiva !== 'recepcion' && escanerActivo) {
      setEscanerActivo(false);
    }
  }, [seccionActiva, escanerActivo]);

  useEffect(() => {
    if (!escanerActivo || seccionActiva !== 'recepcion' || !sesionValidada) {
      if (scannerInstanceRef.current) {
        scannerInstanceRef.current.clear().catch(() => {});
        scannerInstanceRef.current = null;
      }
      return;
    }

    const timer = setTimeout(() => {
      const el = document.getElementById('tc-qr-reader');
      if (!el) return;

      const scanner = new Html5QrcodeScanner(
        'tc-qr-reader',
        { fps: 10, qrbox: { width: 220, height: 220 }, rememberLastUsedCamera: true },
        false
      );
      scannerInstanceRef.current = scanner;

      scanner.render(
        (textoEscaneado) => {
          setCodigoManual(textoEscaneado);
          buscarCitaPorValor(textoEscaneado);
          setEscanerActivo(false);
        },
        () => {}
      );
    }, 80);

    return () => {
      clearTimeout(timer);
      if (scannerInstanceRef.current) {
        scannerInstanceRef.current.clear().catch(() => {});
        scannerInstanceRef.current = null;
      }
    };
  }, [escanerActivo, seccionActiva, sesionValidada]);

  const seleccionarModulo = (idModulo) => {
    if (!permisos.modulosPermitidos.includes(idModulo)) {
      setErrorMsg(
        `Módulo bloqueado para el perfil ${perfilActivo}. Solo ADMINISTRATIVO tiene acceso completo.`
      );
      return;
    }
    setErrorMsg('');
    setSeccionActiva(idModulo);
  };

  const buscarCitaPorValor = (valor) => {
    const limpio = String(valor || '').trim();
    if (!limpio) {
      setErrorMsg('Escribe o escanea un ID de cita, teléfono o placa.');
      return;
    }

    const lower = limpio.toLowerCase();
    const encontrada = citas.find(
      (c) =>
        String(c.id || '').toLowerCase() === lower ||
        String(c.id || '').toLowerCase().includes(lower) ||
        String(c.telefono || '').replace(/\s+/g, '').includes(limpio.replace(/\s+/g, '')) ||
        String(c.placa || '').toLowerCase() === lower ||
        String(c.cliente_nombre || '').toLowerCase().includes(lower)
    );

    if (encontrada) {
      setCitaEncontrada(encontrada);
      setErrorMsg('');
    } else {
      setCitaEncontrada(null);
      setErrorMsg(`No se encontró ninguna cita con "${limpio}".`);
    }
  };

  const handleCrearCita = async (e) => {
    e.preventDefault();
    if (
      !clienteNombre.trim() ||
      !telefono.trim() ||
      !correo.trim() ||
      !modelo.trim() ||
      !fechaDia ||
      !fechaHora
    ) {
      setErrorMsg('Completa todos los campos obligatorios marcados con * (y elige un horario disponible).');
      return;
    }

    if (horariosOcupadosFecha.has(fechaHora)) {
      setErrorMsg(`El horario ${fechaHora} hrs del ${fechaDia} ya está apartado. Selecciona otro.`);
      return;
    }

    setGuardandoCita(true);
    setErrorMsg('');

    const fechaCompleta = new Date(`${fechaDia}T${fechaHora}:00`).toISOString();

    const nuevaCita = {
      cliente_nombre: clienteNombre.trim(),
      telefono: telefono.trim(),
      correo: correo.trim(),
      modelo: modelo.trim(),
      placa: placa.trim().toUpperCase(),
      vin: vin.trim().toUpperCase(),
      tipo_servicio: tipoServicio,
      agente_citas: agenteCitas,
      fecha_cita: fechaCompleta,
      requiere_valet: requiereValet,
      notas: notas.trim(),
      estado: 'Pendiente',
    };

    try {
      const { data, error } = await supabase
        .from('citas')
        .insert([nuevaCita])
        .select()
        .single();

      if (error) throw error;

      await enviarCitaAMake({
        nombre: clienteNombre,
        telefono,
        correo,
        modelo,
        numeroPlaca: placa,
        vin,
        tipoServicio,
        fechaDia,
        fechaHora,
        agenteCitas,
        requiereValet,
        comentariosAdicionales: notas,
        testMode: false,
      });

      setCitaActualQR(data);
      setClienteNombre('');
      setTelefono('');
      setCorreo('');
      setModelo('');
      setPlaca('');
      setVin('');
      setRequiereValet(false);
      setNotas('');
      registrarBitacora(`Registró cita para ${data.cliente_nombre} (${agenteCitas}) el ${fechaDia} ${fechaHora}`);
      mostrarAviso(`Cita registrada y horario ${fechaHora} hrs apartado.`);
      await cargarCitas();
    } catch (err) {
      setErrorMsg(err?.message || 'Error al guardar la cita en Supabase.');
    } finally {
      setGuardandoCita(false);
    }
  };

  const descargarQR = () => {
    const qrCanvas = qrCanvasRef.current?.querySelector('canvas');
    if (!qrCanvas || !citaActualQR) return;

    const margen = 24;
    const canvasFinal = document.createElement('canvas');
    canvasFinal.width = qrCanvas.width + margen * 2;
    canvasFinal.height = qrCanvas.height + margen * 2;

    const ctx = canvasFinal.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasFinal.width, canvasFinal.height);
    ctx.drawImage(qrCanvas, margen, margen);

    const nombreLimpio = String(citaActualQR.cliente_nombre || 'Cliente').replace(
      /\s+/g,
      '_'
    );
    const enlace = document.createElement('a');
    enlace.download = `QR_Cita_${nombreLimpio}.png`;
    enlace.href = canvasFinal.toDataURL('image/png');
    enlace.click();
  };

  const actualizarEstadoCita = async (id, nuevoEstado) => {
    if (!permisos.puedeCambiarEstado) {
      setErrorMsg('Tu perfil no tiene permiso para cambiar estados.');
      return;
    }
    try {
      const { data, error } = await supabase
        .from('citas')
        .update({ estado: nuevoEstado })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (citaEncontrada?.id === id) {
        setCitaEncontrada(data);
      }
      registrarBitacora(`Actualizó estado de cita ${id} a "${nuevoEstado}"`);
      mostrarAviso(`Estado actualizado a: ${nuevoEstado}`);
      await cargarCitas();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo actualizar el estado.');
    }
  };

  const eliminarCita = async (id) => {
    if (!permisos.puedeBorrarCita) {
      setErrorMsg('Solo el perfil ADMINISTRATIVO puede eliminar registros.');
      return;
    }
    try {
      const { error } = await supabase.from('citas').delete().eq('id', id);
      if (error) throw error;
      if (citaEncontrada?.id === id) setCitaEncontrada(null);
      if (citaActualQR?.id === id) setCitaActualQR(null);
      registrarBitacora(`Eliminó cita con ID ${id}`);
      mostrarAviso('Cita eliminada.');
      await cargarCitas();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo eliminar la cita.');
    }
  };

  const handleRegistrarSinCita = async (e) => {
    e.preventDefault();
    if (!walkInNombre.trim() || !walkInTelefono.trim() || !walkInModelo.trim()) {
      setErrorMsg('Completa nombre, teléfono y modelo para registrar sin cita.');
      return;
    }

    setGuardandoWalkIn(true);
    setErrorMsg('');

    const filaSinCita = {
      cliente_nombre: walkInNombre.trim(),
      telefono: walkInTelefono.trim(),
      correo: walkInCorreo.trim(),
      modelo: walkInModelo.trim(),
      tipo_servicio: walkInServicio,
      agente_citas: agenteCitas,
      fecha_cita: new Date().toISOString(),
      estado: 'Sin cita',
    };

    try {
      const { data, error } = await supabase
        .from('citas')
        .insert([filaSinCita])
        .select()
        .single();

      if (error) throw error;

      setCitaEncontrada(data);
      setCitaActualQR(data);
      setWalkInNombre('');
      setWalkInTelefono('');
      setWalkInCorreo('');
      setWalkInModelo('');
      registrarBitacora(`Registró ingreso sin cita para ${data.cliente_nombre}`);
      mostrarAviso('Ingreso sin cita registrado.');
      await cargarCitas();
    } catch (err) {
      setErrorMsg(err?.message || 'Error al registrar sin cita.');
    } finally {
      setGuardandoWalkIn(false);
    }
  };

  const exportarExcelCsv = () => {
    if (!permisos.puedeExportar) {
      setErrorMsg('Tu perfil no tiene permiso para exportar datos.');
      return;
    }
    const encabezados = [
      'Periodo',
      'ID',
      'Cliente',
      'Telefono',
      'Correo',
      'Modelo',
      'Placa',
      'VIN',
      'Agente_Citas',
      'Tipo_Servicio',
      'Fecha_Cita',
      'Valet',
      'Estado',
    ];
    const filas = citasPeriodo.map((c) => [
      periodoReporte,
      c.id || '',
      c.cliente_nombre || '',
      c.telefono || '',
      c.correo || '',
      c.modelo || '',
      c.placa || '',
      c.vin || '',
      c.agente_citas || 'Sin asignar',
      c.tipo_servicio || '',
      c.fecha_cita || '',
      c.requiere_valet ? 'Si' : 'No',
      c.estado || '',
    ]);
    const csv = [encabezados, ...filas]
      .map((row) =>
        row.map((val) => `"${String(val).replaceAll('"', '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Reporte-${periodoReporte}-CRM-Toyota-Cuautitlan-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    registrarBitacora(`Exportó reporte ${periodoReporte} en Excel/CSV`);
    mostrarAviso(`Reporte ${periodoReporte} descargado para Excel.`);
  };

  const exportarPdf = () => {
    if (!permisos.puedeExportar) {
      setErrorMsg('Tu perfil no tiene permiso para exportar reportes.');
      return;
    }
    registrarBitacora(`Generó vista de impresión/PDF (${periodoReporte})`);
    window.print();
  };

  const conversaciones = useMemo(() => {
    const mapa = new Map();

    mensajesInbox.forEach((m) => {
      const tel = normalizarTelefonoMX(m.telefono);
      if (!tel) return;

      if (!mapa.has(tel)) {
        const ultimos10 = tel.slice(-10);
        const citaCliente = citas.find(
          (c) => String(c.telefono || '').replace(/\D/g, '').slice(-10) === ultimos10
        );
        mapa.set(tel, {
          telefono: tel,
          nombre: citaCliente?.cliente_nombre || m.nombre_contacto || `+${tel}`,
          vehiculo: citaCliente
            ? `${citaCliente.modelo}${citaCliente.placa ? ` (${citaCliente.placa})` : ''}`
            : '',
          ultimoMensaje: m.texto,
          ultimaFecha: m.created_at,
          ultimoEsCliente: m.direccion === 'entrante',
          mensajes: [],
        });
      }

      const conv = mapa.get(tel);
      if (conv.nombre.startsWith('+') && m.nombre_contacto) {
        conv.nombre = m.nombre_contacto;
      }
      conv.mensajes.push(m);
      conv.ultimoMensaje = m.texto;
      conv.ultimaFecha = m.created_at;
      conv.ultimoEsCliente = m.direccion === 'entrante';
    });

    return Array.from(mapa.values()).sort(
      (a, b) => new Date(b.ultimaFecha) - new Date(a.ultimaFecha)
    );
  }, [mensajesInbox, citas]);

  const conversacionesFiltradas = useMemo(() => {
    const q = busquedaInbox.trim().toLowerCase();
    if (!q) return conversaciones;
    return conversaciones.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.telefono.includes(q) ||
        c.vehiculo.toLowerCase().includes(q) ||
        c.ultimoMensaje.toLowerCase().includes(q)
    );
  }, [conversaciones, busquedaInbox]);

  const conversacionActiva = useMemo(
    () => conversaciones.find((c) => c.telefono === chatActivo) || null,
    [conversaciones, chatActivo]
  );

  const mensajesChatActual = conversacionActiva ? conversacionActiva.mensajes : [];

  const estadoVentana24h = useMemo(
    () => calcularVentana24h(mensajesChatActual),
    [mensajesChatActual]
  );

  useEffect(() => {
    if (!chatActivo) return;
    setModoEnvio(estadoVentana24h.abierta ? 'text' : 'template');
  }, [chatActivo, estadoVentana24h.abierta]);

  useEffect(() => {
    if (seccionActiva === 'inbox') {
      finMensajesRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [mensajesChatActual.length, chatActivo, seccionActiva]);

  const abrirChatDesdeCita = (cita) => {
    if (!permisos.modulosPermitidos.includes('inbox')) {
      setErrorMsg('Tu perfil no tiene acceso al Inbox Omnicanal.');
      return;
    }
    const tel = normalizarTelefonoMX(cita.telefono);
    if (!tel) {
      setErrorMsg('Esta cita no tiene un teléfono válido.');
      return;
    }
    setChatActivo(tel);
    setTelefonoDestino(tel);
    setSeccionActiva('inbox');
  };

  const enviarMensajeWhatsApp = async (e) => {
    e.preventDefault();
    const destinoFinal = normalizarTelefonoMX(chatActivo || telefonoDestino);
    if (!destinoFinal) {
      setErrorMsg('Selecciona una conversación o escribe un número de teléfono destino.');
      return;
    }

    if (modoEnvio === 'text' && !mensajeNuevo.trim()) {
      setErrorMsg('Escribe un mensaje para enviar al cliente.');
      return;
    }

    const listaParams = paramsPlantilla
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const ultimos10 = destinoFinal.slice(-10);
    const citaRelacionada = citas.find(
      (c) => String(c.telefono || '').replace(/\D/g, '').slice(-10) === ultimos10
    );
    const nombreDetectado =
      conversacionActiva?.nombre && !conversacionActiva.nombre.startsWith('+')
        ? conversacionActiva.nombre
        : citaRelacionada?.cliente_nombre || null;

    setEnviandoMensaje(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.functions.invoke('enviar-whatsapp', {
        body: {
          destination: destinoFinal,
          nombreContacto: nombreDetectado,
          tipo: modoEnvio,
          texto: mensajeNuevo.trim(),
          params: modoEnvio === 'template' ? listaParams : [],
          emisorTipo: 'agente',
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setChatActivo(destinoFinal);
      setMensajeNuevo('');
      setParamsPlantilla('');
      registrarBitacora(
        `Envió ${modoEnvio === 'template' ? 'plantilla' : 'mensaje'} WhatsApp a +${destinoFinal}`
      );
      mostrarAviso('Mensaje enviado correctamente por Gupshup.');
      await cargarMensajesInbox();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo enviar el mensaje por Gupshup.');
    } finally {
      setEnviandoMensaje(false);
    }
  };

  const citasPeriodo = useMemo(
    () => citas.filter((c) => estaEnPeriodo(c.fecha_cita || c.created_at, periodoReporte)),
    [citas, periodoReporte]
  );

  const citasFiltradas = useMemo(() => {
    return citas.filter((c) => {
      return filtroEstado === 'Todos' || (c.estado || 'Pendiente') === filtroEstado;
    });
  }, [citas, filtroEstado]);

  // Agrupación de expedientes en "carpetitas" por VIN (o placa/teléfono si no hay VIN)
  const carpetasExpedientes = useMemo(() => {
    const mapa = new Map();

    const ordenadas = [...citas].sort(
      (a, b) =>
        new Date(b.fecha_cita || b.created_at || 0) -
        new Date(a.fecha_cita || a.created_at || 0)
    );

    ordenadas.forEach((c) => {
      const vinLimpio = String(c.vin || '').trim().toUpperCase();
      const placaLimpia = String(c.placa || '').trim().toUpperCase();
      const telLimpio = String(c.telefono || '').replace(/\D/g, '').slice(-10);

      const key = vinLimpio
        ? `VIN:${vinLimpio}`
        : placaLimpia
        ? `PLACA:${placaLimpia}`
        : `TEL:${telLimpio || c.id}`;

      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          vin: vinLimpio || 'Sin VIN registrado',
          tieneVin: Boolean(vinLimpio),
          modelo: c.modelo || 'Sin modelo',
          anio: extraerAnioModelo(c.modelo),
          placa: placaLimpia || 'N/A',
          cliente: c.cliente_nombre || 'Sin nombre',
          telefono: c.telefono || '',
          correo: c.correo || '',
          ultimaVisita: c.fecha_cita || c.created_at,
          ultimoServicio: c.tipo_servicio || 'Sin especificar',
          visitas: [],
        });
      }

      const carpeta = mapa.get(key);
      if (carpeta.placa === 'N/A' && placaLimpia) carpeta.placa = placaLimpia;
      if (carpeta.anio === 'N/E' && extraerAnioModelo(c.modelo) !== 'N/E') {
        carpeta.anio = extraerAnioModelo(c.modelo);
      }
      carpeta.visitas.push(c);
    });

    const texto = busquedaExpediente.trim().toLowerCase();
    return Array.from(mapa.values())
      .map((carpeta) => ({
        ...carpeta,
        proximoServicio: calcularProximoServicio(carpeta.ultimaVisita),
      }))
      .filter((carpeta) => {
        if (!texto) return true;
        return (
          carpeta.vin.toLowerCase().includes(texto) ||
          carpeta.cliente.toLowerCase().includes(texto) ||
          carpeta.modelo.toLowerCase().includes(texto) ||
          carpeta.placa.toLowerCase().includes(texto) ||
          carpeta.telefono.toLowerCase().includes(texto) ||
          carpeta.anio.toLowerCase().includes(texto) ||
          carpeta.visitas.some((v) =>
            String(v.tipo_servicio || '').toLowerCase().includes(texto)
          )
        );
      });
  }, [citas, busquedaExpediente]);

  const resumenPeriodos = useMemo(() => {
    const calcular = (periodo) => {
      const lista = citas.filter((c) => estaEnPeriodo(c.fecha_cita || c.created_at, periodo));
      const total = lista.length;
      const recepcion = lista.filter(
        (c) => c.estado === 'Recepción' || c.estado === 'En recepción' || c.estado === 'Asistió'
      ).length;
      const pendientes = lista.filter((c) => (c.estado || 'Pendiente') === 'Pendiente').length;
      const llegaronTarde = lista.filter((c) => c.estado === 'Llegó tarde').length;
      const noShow = lista.filter((c) => c.estado === 'No show' || c.estado === 'No asistió').length;
      const sinCita = lista.filter((c) => c.estado === 'Sin cita').length;
      const tasaAsistencia = total > 0 ? Math.round((recepcion / total) * 100) : 0;
      const tasaNoShow = total > 0 ? Math.round((noShow / total) * 100) : 0;

      return { total, recepcion, pendientes, llegaronTarde, noShow, sinCita, tasaAsistencia, tasaNoShow };
    };

    return {
      diario: calcular('diario'),
      semanal: calcular('semanal'),
      mensual: calcular('mensual'),
      anual: calcular('anual'),
    };
  }, [citas]);

  const metricas = useMemo(() => {
    const base = citasPeriodo;
    const stats = resumenPeriodos[periodoReporte] || resumenPeriodos.diario;

    const conteoModelos = {};
    base.forEach((c) => {
      const mod = c.modelo || 'Sin modelo';
      conteoModelos[mod] = (conteoModelos[mod] || 0) + 1;
    });

    const graficaModelos = Object.entries(conteoModelos)
      .map(([modelo, cantidad]) => ({ modelo, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 6);

    const rendimientoAgentes = AGENTES_CITAS_INFO.map(({ nombre, rol }) => {
      const asignadas = base.filter((c) => c.agente_citas === nombre);
      const asistieronAgente = asignadas.filter(
        (c) => c.estado === 'Recepción' || c.estado === 'En recepción' || c.estado === 'Asistió'
      ).length;
      const tardeAgente = asignadas.filter((c) => c.estado === 'Llegó tarde').length;
      const noShowAgente = asignadas.filter(
        (c) => c.estado === 'No show' || c.estado === 'No asistió'
      ).length;
      const tasa =
        asignadas.length > 0
          ? Math.round((asistieronAgente / asignadas.length) * 100)
          : 0;

      return {
        nombre,
        rol,
        total: asignadas.length,
        recepcion: asistieronAgente,
        tasa,
        tarde: tardeAgente,
        noShow: noShowAgente,
      };
    });

    return {
      ...stats,
      graficaModelos,
      rendimientoAgentes,
    };
  }, [citasPeriodo, resumenPeriodos, periodoReporte]);

  if (verificandoSesion) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center text-sm">
        Cargando CRM TOYOTA CUAUTITLÁN...
      </div>
    );
  }

  if (!sesionValidada) {
    return (
      <div className="min-h-screen bg-[#0b1120] flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-white text-slate-900 rounded-2xl p-6 md:p-8 shadow-2xl space-y-5"
        >
          <div className="space-y-3">
            <img
              src={LOGO_URL}
              alt="Toyota Cuautitlán"
              className="h-11 w-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                CRM TOYOTA CUAUTITLÁN
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Ingresa tu correo, contraseña y selecciona el perfil asignado a tu cuenta.
              </p>
            </div>
          </div>

          {errorLogin && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 px-3.5 py-2.5 rounded-xl text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorLogin}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              value={correoLogin}
              onChange={(e) => setCorreoLogin(e.target.value)}
              placeholder="usuario@toyotacuautitlan.com.mx"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={passwordLogin}
              onChange={(e) => setPasswordLogin(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Perfil al que perteneces
            </label>
            <select
              value={perfilSeleccionado}
              onChange={(e) => setPerfilSeleccionado(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              {PERFILES_DISPONIBLES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={iniciandoSesion}
            className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition"
          >
            <Lock className="w-4 h-4" />
            {iniciandoSesion ? 'Validando acceso...' : 'Entrar al CRM'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 flex flex-col md:flex-row">
      <aside className="w-full md:w-72 bg-[#0b1120] text-slate-200 flex flex-col justify-between shrink-0 print:hidden">
        <div>
          <div className="p-4 border-b border-slate-800/80 bg-white">
            <img
              src={LOGO_URL}
              alt="Toyota Cuautitlán"
              className="h-9 w-auto object-contain"
            />
          </div>

          <div className="px-4 py-2.5 border-b border-slate-800/80 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              CRM TOYOTA CUAUTITLÁN
            </span>
            <span className="font-bold text-slate-400">PROD</span>
          </div>

          <nav className="p-2.5 space-y-1">
            {MENU_LATERAL.map((item) => {
              const Icono = item.icon;
              const permitido = permisos.modulosPermitidos.includes(item.id);
              const activo = seccionActiva === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => seleccionarModulo(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                    activo
                      ? 'bg-red-600 text-white shadow-sm'
                      : permitido
                      ? 'text-slate-300 hover:bg-slate-800/80'
                      : 'text-slate-500 hover:bg-slate-900/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icono className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </span>

                  <span className="flex items-center gap-1.5 shrink-0 ml-2">
                    {item.badgeTipo === 'citas' && (
                      <span className="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                        {citas.length}
                      </span>
                    )}
                    {item.badgeTipo === 'inbox' && conversaciones.length > 0 && (
                      <span className="bg-emerald-400 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                        {conversaciones.length}
                      </span>
                    )}
                    {item.badgeTexto && (
                      <span className="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        {item.badgeTexto}
                      </span>
                    )}
                    {!permitido && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800/80 space-y-2.5">
          <button
            type="button"
            onClick={() => seleccionarModulo('agenda')}
            className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-950 font-bold py-2.5 rounded-xl text-xs shadow-sm transition"
          >
            <Plus className="w-4 h-4 text-red-600" />
            Nueva Cita
          </button>

          <button
            type="button"
            onClick={handleCerrarSesion}
            className="w-full inline-flex items-center justify-center gap-2 bg-slate-800/90 hover:bg-slate-700 text-slate-300 py-2 rounded-xl text-[11px] font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión ({perfilActivo})
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg md:text-xl font-extrabold text-slate-900">
              {MENU_LATERAL.find((m) => m.id === seccionActiva)?.label || 'Dashboard'}
            </h1>
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              WhatsApp Meta: {WHATSAPP_META_NUMERO}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <span className="text-red-600 font-bold">Rol Activo:</span>
              <span className="font-bold text-slate-800">
                {perfilActivo} ({correoActivo.split('@')[0]})
              </span>
            </div>

            {permisos.puedeExportar && (
              <>
                <button
                  type="button"
                  onClick={exportarExcelCsv}
                  className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={exportarPdf}
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
                >
                  <FileText className="w-3.5 h-3.5" />
                  PDF
                </button>
              </>
            )}

            <div className="w-8 h-8 rounded-full bg-red-600 text-white font-bold text-xs flex items-center justify-center">
              TC
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
          {avisoOk && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-semibold print:hidden">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{avisoOk}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl text-xs font-medium print:hidden">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="underline font-bold"
              >
                Cerrar
              </button>
            </div>
          )}

          {seccionActiva === 'dashboard' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { id: 'diario', titulo: 'Hoy (Diario)' },
                  { id: 'semanal', titulo: 'Esta Semana' },
                  { id: 'mensual', titulo: 'Este Mes' },
                  { id: 'anual', titulo: 'Este Año' },
                ].map((item) => {
                  const s = resumenPeriodos[item.id];
                  const activo = periodoReporte === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPeriodoReporte(item.id)}
                      className={`text-left p-4 rounded-2xl border transition ${
                        activo
                          ? 'bg-red-600 text-white border-red-600 shadow-sm'
                          : 'bg-white text-slate-900 border-slate-200 hover:border-red-300'
                      }`}
                    >
                      <div
                        className={`text-[11px] font-bold uppercase ${
                          activo ? 'text-red-100' : 'text-slate-500'
                        }`}
                      >
                        {item.titulo}
                      </div>
                      <div className="text-2xl font-extrabold mt-1">{s.total} citas</div>
                      <div
                        className={`text-[11px] mt-1 font-semibold ${
                          activo ? 'text-red-100' : 'text-emerald-600'
                        }`}
                      >
                        Asistencia: {s.tasaAsistencia}% ({s.recepcion}) · No show: {s.noShow}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">Citas Generadas</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{metricas.total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">Recepción (% Show-up)</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                    {metricas.recepcion}
                    <span className="text-xs font-bold ml-1">({metricas.tasaAsistencia}%)</span>
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">Pendientes</p>
                  <p className="text-2xl font-extrabold text-slate-700 mt-1">{metricas.pendientes}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">Sin cita (Walk-in)</p>
                  <p className="text-2xl font-extrabold text-blue-600 mt-1">{metricas.sinCita}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">Llegaron tarde</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1">{metricas.llegaronTarde}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] text-slate-500 font-semibold">No show</p>
                  <p className="text-2xl font-extrabold text-red-600 mt-1">
                    {metricas.noShow}
                    <span className="text-xs font-bold ml-1">({metricas.tasaNoShow}%)</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200">
                  <h2 className="text-sm font-bold text-slate-800 mb-3">
                    Citas por Modelo ({periodoReporte.toUpperCase()})
                  </h2>
                  {metricas.graficaModelos.length === 0 ? (
                    <p className="text-xs text-slate-400 py-16 text-center">
                      Aún no hay citas registradas en este periodo.
                    </p>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={metricas.graficaModelos}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="modelo" />
                          <YAxis allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="cantidad" fill="#dc2626" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h2 className="text-sm font-bold text-slate-800">
                    Área de Citas (4 Responsables)
                  </h2>
                  <div className="space-y-3">
                    {metricas.rendimientoAgentes.map((ag) => (
                      <div key={ag.nombre} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-800">{ag.nombre}</div>
                            <div className="text-[10px] text-slate-400">{ag.rol}</div>
                          </div>
                          <span className="font-extrabold text-slate-900">{ag.total} citas</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${Math.min(100, ag.tasa)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Recepción: {ag.recepcion} ({ag.tasa}%)</span>
                          <span>
                            Tarde: {ag.tarde} · No show: {ag.noShow}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {seccionActiva === 'agenda' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form
                  onSubmit={handleCrearCita}
                  className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-4"
                >
                  <h2 className="text-base font-extrabold text-slate-900">
                    Agendar Cita de Servicio
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nombre completo del cliente <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={clienteNombre}
                        onChange={(e) => setClienteNombre(e.target.value)}
                        placeholder="Ej. Carlos Mendoza"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Teléfono / WhatsApp <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        placeholder="Ej. 55 1234 5678"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Correo electrónico <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={correo}
                        onChange={(e) => setCorreo(e.target.value)}
                        placeholder="Ej. cliente@correo.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Modelo y año del vehículo <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={modelo}
                        onChange={(e) => setModelo(e.target.value)}
                        placeholder="Ej. Corolla 2024"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Número de Placa
                      </label>
                      <input
                        type="text"
                        value={placa}
                        onChange={(e) => setPlaca(e.target.value)}
                        placeholder="Ej. ABC-123-D"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Asesor de citas <span className="text-red-600">*</span>
                      </label>
                      <select
                        value={agenteCitas}
                        onChange={(e) => setAgenteCitas(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        {AGENTES_CITAS.map((ag) => (
                          <option key={ag} value={ag}>
                            {ag}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        VIN (Número de Serie - 17 caracteres)
                      </label>
                      <input
                        type="text"
                        maxLength={17}
                        value={vin}
                        onChange={(e) => setVin(e.target.value)}
                        placeholder="Ej. 1HGCM82633A004352"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tipo de servicio <span className="text-red-600">*</span>
                      </label>
                      <select
                        value={tipoServicio}
                        onChange={(e) => setTipoServicio(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="Mantenimiento">Mantenimiento</option>
                        <option value="Diagnóstico">Diagnóstico</option>
                        <option value="Reparación">Reparación</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fecha de cita <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={fechaDia}
                        onChange={(e) => setFechaDia(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Horario disponible (07:00 a 17:00 hrs) <span className="text-red-600">*</span>
                        </label>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {horariosDisponibles.length} libres · {horariosOcupadosFecha.size} apartados
                        </span>
                      </div>

                      {horariosDisponibles.length === 0 ? (
                        <div className="px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs font-semibold text-amber-800">
                          Ya no quedan horarios disponibles para el {fechaDia}. Elige otra fecha.
                        </div>
                      ) : (
                        <select
                          required
                          value={fechaHora}
                          onChange={(e) => setFechaHora(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          {horariosDisponibles.map((h) => (
                            <option key={h} value={h}>
                              {h} hrs
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiereValet}
                          onChange={(e) => setRequiereValet(e.target.checked)}
                          className="w-4 h-4 accent-red-600"
                        />
                        Requiere servicio de Valet (Sin costo)
                      </label>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Comentarios adicionales
                      </label>
                      <textarea
                        rows={2}
                        value={notas}
                        onChange={(e) => setNotas(e.target.value)}
                        placeholder="Detalles adicionales del servicio o vehículo..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={guardandoCita || horariosDisponibles.length === 0}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg text-sm transition"
                  >
                    {guardandoCita ? 'Guardando...' : 'Generar Cita y Código QR'}
                  </button>
                </form>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center space-y-3">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Pase QR del Cliente
                  </h2>
                  {citaActualQR ? (
                    <>
                      <p className="font-bold text-sm text-slate-900">
                        {citaActualQR.cliente_nombre}
                      </p>
                      <p className="text-xs font-semibold text-red-600">
                        {citaActualQR.tipo_servicio} · {citaActualQR.modelo}
                      </p>
                      <div ref={qrCanvasRef} className="p-3 bg-white border border-slate-200 rounded-xl">
                        <QRCodeCanvas value={String(citaActualQR.id)} size={180} level="H" />
                      </div>
                      <button
                        type="button"
                        onClick={descargarQR}
                        className="w-full bg-red-50 hover:bg-red-100 text-red-700 font-semibold py-2 rounded-lg text-xs"
                      >
                        Descargar QR para WhatsApp
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Registra una cita o selecciona una de la tabla para ver su QR.
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Citas Registradas
                  </h2>
                  <div className="flex items-center gap-2">
                    <select
                      value={filtroEstado}
                      onChange={(e) => setFiltroEstado(e.target.value)}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                    >
                      <option value="Todos">Todos los estados</option>
                      {ESTADOS_RECEPCION.map((est) => (
                        <option key={est} value={est}>
                          {est}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={cargarCitas}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Actualizar
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 px-3">Cliente</th>
                        <th className="py-2.5 px-3">Vehículo / VIN</th>
                        <th className="py-2.5 px-3">Asesor</th>
                        <th className="py-2.5 px-3">Fecha y Hora</th>
                        <th className="py-2.5 px-3">Estado</th>
                        <th className="py-2.5 px-3">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cargando ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-500">
                            Cargando citas...
                          </td>
                        </tr>
                      ) : citasFiltradas.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-500">
                            No hay citas para mostrar.
                          </td>
                        </tr>
                      ) : (
                        citasFiltradas.map((cita) => (
                          <tr key={cita.id} className="border-b border-slate-100">
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{cita.cliente_nombre}</div>
                              <div className="text-slate-500">{cita.telefono}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-800">
                                {cita.modelo} {cita.placa ? `(${cita.placa})` : ''}
                              </div>
                              <div className="text-slate-500">VIN: {cita.vin || 'N/A'}</div>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-700">
                              {cita.agente_citas || 'Sin asignar'}
                            </td>
                            <td className="py-2.5 px-3">
                              {cita.fecha_cita
                                ? new Date(cita.fecha_cita).toLocaleString('es-MX', {
                                    dateStyle: 'medium',
                                    timeStyle: 'short',
                                  })
                                : ''}
                            </td>
                            <td className="py-2.5 px-3">
                              {permisos.puedeCambiarEstado ? (
                                <select
                                  value={cita.estado || 'Pendiente'}
                                  onChange={(e) => actualizarEstadoCita(cita.id, e.target.value)}
                                  className="px-2 py-1 border border-slate-300 rounded-md text-xs bg-white font-semibold"
                                >
                                  {ESTADOS_RECEPCION.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="font-semibold">{cita.estado || 'Pendiente'}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setCitaActualQR(cita)}
                                className="px-2.5 py-1 bg-red-50 text-red-700 rounded-md font-semibold hover:bg-red-100"
                              >
                                Ver QR
                              </button>
                              {permisos.modulosPermitidos.includes('inbox') && (
                                <button
                                  type="button"
                                  onClick={() => abrirChatDesdeCita(cita)}
                                  className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md font-semibold hover:bg-emerald-100"
                                  title="Abrir chat en Inbox Omnicanal"
                                >
                                  WhatsApp
                                </button>
                              )}
                              {permisos.puedeBorrarCita && (
                                <button
                                  type="button"
                                  onClick={() => eliminarCita(cita.id)}
                                  className="p-1 text-slate-400 hover:text-red-600"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {seccionActiva === 'recepcion' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Validación por QR / Folio
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEscanerActivo((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {escanerActivo ? 'Cerrar cámara' : 'Escanear QR'}
                  </button>
                </div>

                {escanerActivo && <div id="tc-qr-reader" className="w-full" />}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codigoManual}
                    onChange={(e) => setCodigoManual(e.target.value)}
                    placeholder="ID de cita, placa, teléfono o nombre..."
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => buscarCitaPorValor(codigoManual)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold"
                  >
                    Buscar
                  </button>
                </div>

                {citaEncontrada && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                    <div className="font-bold text-sm text-slate-900">
                      {citaEncontrada.cliente_nombre} · {citaEncontrada.modelo}
                    </div>
                    <div className="text-slate-600">
                      Estado actual: <strong>{citaEncontrada.estado}</strong>
                    </div>
                    {permisos.puedeCambiarEstado && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {ESTADOS_RECEPCION.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => actualizarEstadoCita(citaEncontrada.id, st)}
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded-md font-semibold hover:bg-slate-100"
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleRegistrarSinCita}
                className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3"
              >
                <h2 className="text-base font-extrabold text-slate-900">
                  Registro Express Sin Cita
                </h2>
                <input
                  type="text"
                  required
                  value={walkInNombre}
                  onChange={(e) => setWalkInNombre(e.target.value)}
                  placeholder="Nombre del cliente *"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <input
                  type="tel"
                  required
                  value={walkInTelefono}
                  onChange={(e) => setWalkInTelefono(e.target.value)}
                  placeholder="Teléfono *"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <input
                  type="email"
                  value={walkInCorreo}
                  onChange={(e) => setWalkInCorreo(e.target.value)}
                  placeholder="Correo electrónico"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <input
                  type="text"
                  required
                  value={walkInModelo}
                  onChange={(e) => setWalkInModelo(e.target.value)}
                  placeholder="Modelo del vehículo *"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <select
                  value={walkInServicio}
                  onChange={(e) => setWalkInServicio(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Mantenimiento">Mantenimiento</option>
                  <option value="Diagnóstico">Diagnóstico</option>
                  <option value="Reparación">Reparación</option>
                </select>
                <button
                  type="submit"
                  disabled={guardandoWalkIn}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg text-xs"
                >
                  {guardandoWalkIn ? 'Registrando...' : 'Registrar Sin Cita'}
                </button>
              </form>
            </div>
          )}

          {seccionActiva === 'inbox' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-3 min-h-[580px]">
              <div className="border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                      <MessageSquare className="w-4 h-4 text-red-600" />
                      Conversaciones ({conversaciones.length})
                    </span>
                    <button
                      type="button"
                      onClick={cargarMensajesInbox}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                      title="Recargar conversaciones"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={busquedaInbox}
                      onChange={(e) => setBusquedaInbox(e.target.value)}
                      placeholder="Filtrar por nombre, teléfono o auto..."
                      className="w-full pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      type="tel"
                      value={telefonoDestino}
                      onChange={(e) => setTelefonoDestino(e.target.value)}
                      placeholder="Nuevo número (10 dígitos)..."
                      className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const limpio = normalizarTelefonoMX(telefonoDestino);
                        if (!limpio) {
                          setErrorMsg('Escribe un número válido para abrir el chat.');
                          return;
                        }
                        setChatActivo(limpio);
                      }}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold"
                    >
                      Abrir
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[450px]">
                  {conversacionesFiltradas.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">
                      Aún no hay chats. Cuando un cliente escriba a {WHATSAPP_META_NUMERO} o envíes una plantilla, aparecerá aquí en tiempo real.
                    </p>
                  ) : (
                    conversacionesFiltradas.map((conv) => {
                      const seleccionado = chatActivo === conv.telefono;
                      return (
                        <button
                          key={conv.telefono}
                          type="button"
                          onClick={() => {
                            setChatActivo(conv.telefono);
                            setTelefonoDestino(conv.telefono);
                          }}
                          className={`w-full text-left p-3.5 transition ${
                            seleccionado
                              ? 'bg-red-50 border-l-4 border-red-600'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                              {conv.ultimoEsCliente && (
                                <span
                                  className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                                  title="Último mensaje del cliente"
                                />
                              )}
                              {conv.nombre}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(conv.ultimaFecha).toLocaleTimeString('es-MX', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          {conv.vehiculo && (
                            <div className="text-[11px] font-semibold text-red-600 truncate mt-0.5">
                              {conv.vehiculo}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {conv.ultimoMensaje}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 flex flex-col">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {chatActivo
                        ? conversacionActiva?.nombre || `+${chatActivo}`
                        : 'Selecciona o inicia una conversación'}
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                      <span>
                        {chatActivo
                          ? `WhatsApp: +${chatActivo}`
                          : `Línea oficial: ${WHATSAPP_META_NUMERO}`}
                      </span>
                      {conversacionActiva?.vehiculo && (
                        <span className="text-red-600 font-semibold">
                          · {conversacionActiva.vehiculo}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {chatActivo && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          estadoVentana24h.abierta
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {estadoVentana24h.texto}
                      </span>
                    )}

                    <div className="inline-flex rounded-lg bg-slate-200 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setModoEnvio('text')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          modoEnvio === 'text'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Chat libre
                      </button>
                      <button
                        type="button"
                        onClick={() => setModoEnvio('template')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          modoEnvio === 'template'
                            ? 'bg-red-600 text-white shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Plantilla
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#f8fafc] max-h-[410px]">
                  {mensajesChatActual.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-12">
                      {chatActivo
                        ? 'Aún no hay mensajes con este número. Envía una Plantilla para iniciar el contacto.'
                        : 'Elige una conversación de la izquierda o escribe un teléfono para comenzar.'}
                    </p>
                  ) : (
                    mensajesChatActual.map((m) => {
                      const esSaliente = m.direccion === 'saliente';
                      const fecha = new Date(m.created_at).toLocaleString('es-MX', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-2xl text-xs max-w-md shadow-sm ${
                            esSaliente
                              ? 'bg-red-600 text-white ml-auto rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <div className="whitespace-pre-wrap break-words">{m.texto}</div>
                          <div
                            className={`text-[10px] mt-1 flex items-center justify-end gap-1.5 ${
                              esSaliente ? 'text-red-100' : 'text-slate-400'
                            }`}
                          >
                            <span>{fecha}</span>
                            {esSaliente && (
                              <span
                                className={`capitalize font-semibold ${
                                  m.estado_meta === 'fallido' ? 'text-amber-200 underline' : ''
                                }`}
                              >
                                · {m.estado_meta}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={finMensajesRef} />
                </div>

                <form
                  onSubmit={enviarMensajeWhatsApp}
                  className="p-3.5 border-t border-slate-200 bg-white space-y-2"
                >
                  {modoEnvio === 'template' && (
                    <input
                      type="text"
                      value={paramsPlantilla}
                      onChange={(e) => setParamsPlantilla(e.target.value)}
                      placeholder="Variables de tu plantilla separadas por coma (ej. Carlos Mendoza, 23 Dic, 10:00 AM)"
                      className="w-full px-3 py-2 border border-amber-300 bg-amber-50/50 rounded-lg text-xs"
                    />
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={mensajeNuevo}
                      onChange={(e) => setMensajeNuevo(e.target.value)}
                      placeholder={
                        modoEnvio === 'template'
                          ? 'Texto descriptivo para el historial del Inbox (opcional)...'
                          : 'Escribe una respuesta normal al cliente...'
                      }
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      type="submit"
                      disabled={enviandoMensaje || !chatActivo}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {enviandoMensaje
                        ? 'Enviando...'
                        : modoEnvio === 'template'
                        ? 'Enviar Plantilla'
                        : 'Enviar'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {seccionActiva === 'expedientes' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Carpetas de Expediente por VIN ({carpetasExpedientes.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Haz clic en una carpeta para ver el historial de servicios (seguimiento recomendado: 6 meses o 10,000 km).
                  </p>
                </div>
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={busquedaExpediente}
                    onChange={(e) => setBusquedaExpediente(e.target.value)}
                    placeholder="Buscar VIN, placa, cliente, modelo..."
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              {carpetasExpedientes.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                  No se encontraron carpetas de expediente con "{busquedaExpediente}".
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {carpetasExpedientes.map((carpeta) => {
                    const abierta = carpetaAbiertaKey === carpeta.key;
                    const prox = carpeta.proximoServicio;

                    return (
                      <div
                        key={carpeta.key}
                        className={`bg-white rounded-2xl border transition overflow-hidden ${
                          abierta
                            ? 'border-red-500 shadow-md md:col-span-2 xl:col-span-3'
                            : 'border-slate-200 hover:border-red-300 shadow-sm'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCarpetaAbiertaKey(abierta ? '' : carpeta.key)}
                          className="w-full text-left p-4 flex items-start gap-3 hover:bg-slate-50/70 transition"
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              abierta
                                ? 'bg-red-600 text-white'
                                : 'bg-amber-50 text-amber-600 border border-amber-200'
                            }`}
                          >
                            {abierta ? (
                              <FolderOpen className="w-5 h-5" />
                            ) : (
                              <Folder className="w-5 h-5" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-extrabold text-sm text-slate-900 truncate">
                                  {carpeta.modelo}
                                </div>
                                <div className="text-[11px] font-mono font-bold text-slate-600 truncate">
                                  VIN: {carpeta.vin}
                                </div>
                              </div>
                              <span className="shrink-0 bg-slate-900 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                {carpeta.visitas.length}{' '}
                                {carpeta.visitas.length === 1 ? 'visita' : 'visitas'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600 mt-2.5 pt-2.5 border-t border-slate-100">
                              <div className="truncate">
                                <span className="text-slate-400">Cliente:</span>{' '}
                                <strong className="text-slate-800">{carpeta.cliente}</strong>
                              </div>
                              <div className="truncate">
                                <span className="text-slate-400">Año:</span>{' '}
                                <strong className="text-slate-800">{carpeta.anio}</strong>
                              </div>
                              <div className="truncate">
                                <span className="text-slate-400">Placa:</span>{' '}
                                <strong className="text-slate-800">{carpeta.placa}</strong>
                              </div>
                              <div className="truncate">
                                <span className="text-slate-400">Último:</span>{' '}
                                <strong className="text-red-600">{carpeta.ultimoServicio}</strong>
                              </div>
                            </div>

                            {prox && (
                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    prox.vencido
                                      ? 'bg-red-50 border-red-200 text-red-700'
                                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  }`}
                                >
                                  <Clock className="w-3 h-3" />
                                  {prox.vencido
                                    ? `Seguimiento vencido (${prox.fechaTexto} o 10,000 km)`
                                    : `Próx. servicio: ${prox.fechaTexto} o 10,000 km`}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                  {abierta ? 'Ocultar historial' : 'Abrir carpeta'}
                                </span>
                              </div>
                            )}
                          </div>
                        </button>

                        {abierta && (
                          <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-extrabold text-slate-800">
                                Historial de servicios de la unidad ({carpeta.visitas.length})
                              </div>
                              {permisos.modulosPermitidos.includes('inbox') &&
                                carpeta.telefono && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      abrirChatDesdeCita({ telefono: carpeta.telefono })
                                    }
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                                  >
                                    Contactar por WhatsApp
                                  </button>
                                )}
                            </div>

                            <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-2 px-3">Fecha</th>
                                    <th className="py-2 px-3">Servicio</th>
                                    <th className="py-2 px-3">Cliente / Tel.</th>
                                    <th className="py-2 px-3">Asesor</th>
                                    <th className="py-2 px-3">Estado</th>
                                    <th className="py-2 px-3">Valet / Notas</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {carpeta.visitas.map((v) => (
                                    <tr key={v.id} className="border-b border-slate-100">
                                      <td className="py-2 px-3 whitespace-nowrap font-semibold text-slate-700">
                                        {v.fecha_cita
                                          ? new Date(v.fecha_cita).toLocaleString('es-MX', {
                                              dateStyle: 'medium',
                                              timeStyle: 'short',
                                            })
                                          : 'N/A'}
                                      </td>
                                      <td className="py-2 px-3 font-bold text-red-600">
                                        {v.tipo_servicio || 'N/A'}
                                      </td>
                                      <td className="py-2 px-3">
                                        <div className="font-semibold text-slate-900">
                                          {v.cliente_nombre}
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                          {v.telefono}
                                        </div>
                                      </td>
                                      <td className="py-2 px-3">
                                        {v.agente_citas || 'Sin asignar'}
                                      </td>
                                      <td className="py-2 px-3 font-semibold">
                                        {v.estado || 'Pendiente'}
                                      </td>
                                      <td className="py-2 px-3 text-slate-600">
                                        {v.requiere_valet ? 'Valet: Sí · ' : ''}
                                        {v.notas || '—'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {seccionActiva === 'agentes' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Equipo de Citas
                </h2>
                <p className="text-xs text-slate-500">
                  Responsables activos del área y su desempeño en el corte actual ({periodoReporte}).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {metricas.rendimientoAgentes.map((ag) => (
                  <div
                    key={ag.nombre}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                  >
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">{ag.nombre}</div>
                      <div className="text-[11px] font-semibold text-red-600">{ag.rol}</div>
                    </div>
                    <div className="text-xs text-slate-700 space-y-1 pt-1 border-t border-slate-200">
                      <div className="flex justify-between">
                        <span>Citas asignadas:</span>
                        <strong>{ag.total}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>En recepción:</span>
                        <strong className="text-emerald-600">
                          {ag.recepcion} ({ag.tasa}%)
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Tarde / No show:</span>
                        <strong className="text-amber-600">
                          {ag.tarde} / {ag.noShow}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {seccionActiva === 'bitacora' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Bitácora de Sesión
              </h2>
              {bitacora.length === 0 ? (
                <p className="text-xs text-slate-500">Sin movimientos registrados en esta sesión.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {bitacora.map((b) => (
                    <li key={b.id} className="text-slate-700 border-b border-slate-100 pb-1.5">
                      <strong>{b.hora}</strong> · {b.usuario}: {b.accion}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!['dashboard', 'agenda', 'recepcion', 'inbox', 'expedientes', 'agentes', 'bitacora'].includes(seccionActiva) && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {MENU_LATERAL.find((m) => m.id === seccionActiva)?.label}
              </h2>
              <p className="text-xs text-slate-600">
                Webhook de Make configurado en:{' '}
                <span className="font-mono font-semibold">{MAKE_WEBHOOK_URL}</span>
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
