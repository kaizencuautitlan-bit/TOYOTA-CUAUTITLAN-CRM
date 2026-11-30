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
  Bot,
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
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://kfspfziawwwzlqfsvpep.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_O8dWIEqgtNt3uSO_964wkg_-3AaUdgV';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const LOGO_URL = '/CUAUTITLAN.png';

const PERFILES_DISPONIBLES = [
  'CITAS',
  'COORDINADOR DE CITAS',
  'GERENCIA',
  'ADMINISTRATIVO',
];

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
  'Asistió',
  'Llegó tarde',
  'No asistió',
  'Sin cita',
];

const MENU_LATERAL = [
  { id: 'dashboard', label: 'Dashboard Gerencial', icon: LayoutDashboard },
  { id: 'agenda', label: 'Agenda de Citas', icon: Calendar, badgeTipo: 'citas' },
  {
    id: 'recepcion',
    label: 'Recepción QR/Sin cita',
    icon: QrCode,
    badgeTexto: 'Express',
  },
  { id: 'inbox', label: 'Inbox Omnicanal', icon: MessageSquare },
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

function generarRespuestaHansei(mensajeUsuario) {
  const texto = String(mensajeUsuario || '').toLowerCase();
  if (texto.includes('ubicacion') || texto.includes('donde') || texto.includes('taller')) {
    return 'Soy Hansei de CRM TOYOTA CUAUTITLÁN. Estamos en Autopista México-Querétaro Km 37.5. Presenta tu código QR al llegar a recepción.';
  }
  if (texto.includes('valet')) {
    return 'Soy Hansei de CRM TOYOTA CUAUTITLÁN. El servicio de Valet es sin costo y se indica al agendar tu cita.';
  }
  if (texto.includes('qr') || texto.includes('cita') || texto.includes('hora')) {
    return 'Soy Hansei de CRM TOYOTA CUAUTITLÁN. Tu cita queda registrada con tu código QR para agilizar tu recepción.';
  }
  return 'Soy Hansei de CRM TOYOTA CUAUTITLÁN. Un asesor revisará tu mensaje para darte seguimiento.';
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

  const [seccionActiva, setSeccionActiva] = useState('agenda');
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [avisoOk, setAvisoOk] = useState('');
  const [busquedaGlobal, setBusquedaGlobal] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  // Campos fieles al formulario original de citas
  const [clienteNombre, setClienteNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [modelo, setModelo] = useState('');
  const [placa, setPlaca] = useState('');
  const [vin, setVin] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Mantenimiento');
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

  // Recepción QR / Sin cita
  const [escanerActivo, setEscanerActivo] = useState(false);
  const [codigoManual, setCodigoManual] = useState('');
  const [citaEncontrada, setCitaEncontrada] = useState(null);
  const [walkInNombre, setWalkInNombre] = useState('');
  const [walkInTelefono, setWalkInTelefono] = useState('');
  const [walkInCorreo, setWalkInCorreo] = useState('');
  const [walkInModelo, setWalkInModelo] = useState('');
  const [walkInServicio, setWalkInServicio] = useState('Mantenimiento');
  const [guardandoWalkIn, setGuardandoWalkIn] = useState(false);

  // Inbox omnicanal (sin datos inventados precargados)
  const [mensajesInbox, setMensajesInbox] = useState([]);
  const [telefonoDestino, setTelefonoDestino] = useState('');
  const [mensajeNuevo, setMensajeNuevo] = useState('');

  // Bitácora real de acciones en la sesión
  const [bitacora, setBitacora] = useState([]);

  const qrCanvasRef = useRef(null);
  const scannerInstanceRef = useRef(null);

  const permisos = useMemo(
    () => obtenerPermisosPorPerfil(perfilActivo),
    [perfilActivo]
  );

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

  useEffect(() => {
    if (!sesionValidada) return;
    cargarCitas();

    const canal = supabase
      .channel('canal-citas-crm-tc')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'citas' },
        () => {
          cargarCitas();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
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
      setErrorMsg('Completa todos los campos obligatorios marcados con *.');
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

      setCitaActualQR(data);
      setClienteNombre('');
      setTelefono('');
      setCorreo('');
      setModelo('');
      setPlaca('');
      setVin('');
      setRequiereValet(false);
      setNotas('');
      registrarBitacora(`Registró cita para ${data.cliente_nombre} (ID: ${data.id})`);
      mostrarAviso('Cita registrada y código QR generado.');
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

  const exportarCsv = () => {
    if (!permisos.puedeExportar) {
      setErrorMsg('Tu perfil no tiene permiso para exportar datos.');
      return;
    }
    const encabezados = [
      'ID',
      'Cliente',
      'Telefono',
      'Correo',
      'Modelo',
      'Placa',
      'VIN',
      'Tipo_Servicio',
      'Fecha_Cita',
      'Valet',
      'Estado',
    ];
    const filas = citas.map((c) => [
      c.id || '',
      c.cliente_nombre || '',
      c.telefono || '',
      c.correo || '',
      c.modelo || '',
      c.placa || '',
      c.vin || '',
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

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Citas-CRM-Toyota-Cuautitlan-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    registrarBitacora('Exportó reporte CSV de citas');
    mostrarAviso('Reporte CSV descargado.');
  };

  const enviarMensajeWhatsApp = (e) => {
    e.preventDefault();
    const limpio = mensajeNuevo.trim();
    if (!limpio) return;

    const hora = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const msgAgente = {
      id: `m-${Date.now()}`,
      destino: telefonoDestino.trim() || 'General',
      emisor: 'agente',
      texto: limpio,
      hora,
    };

    const msgHansei = {
      id: `h-${Date.now() + 1}`,
      destino: telefonoDestino.trim() || 'General',
      emisor: 'hansei',
      texto: generarRespuestaHansei(limpio),
      hora,
    };

    setMensajesInbox((prev) => [...prev, msgAgente, msgHansei]);
    setMensajeNuevo('');
    registrarBitacora(`Envió mensaje en Inbox Omnicanal con respuesta de Hansei`);
  };

  const citasFiltradas = useMemo(() => {
    return citas.filter((c) => {
      const coincideEstado =
        filtroEstado === 'Todos' || (c.estado || 'Pendiente') === filtroEstado;
      const texto = busquedaGlobal.trim().toLowerCase();
      const coincideTexto =
        !texto ||
        String(c.cliente_nombre || '').toLowerCase().includes(texto) ||
        String(c.id || '').toLowerCase().includes(texto) ||
        String(c.modelo || '').toLowerCase().includes(texto) ||
        String(c.placa || '').toLowerCase().includes(texto) ||
        String(c.vin || '').toLowerCase().includes(texto) ||
        String(c.telefono || '').toLowerCase().includes(texto);
      return coincideEstado && coincideTexto;
    });
  }, [citas, busquedaGlobal, filtroEstado]);

  const metricas = useMemo(() => {
    const total = citas.length;
    const pendientes = citas.filter(
      (c) => !c.estado || c.estado === 'Pendiente'
    ).length;
    const asistieron = citas.filter(
      (c) => c.estado === 'Asistió' || c.estado === 'En recepción'
    ).length;
    const sinCita = citas.filter((c) => c.estado === 'Sin cita').length;

    const conteoModelos = {};
    citas.forEach((c) => {
      const mod = c.modelo || 'Sin modelo';
      conteoModelos[mod] = (conteoModelos[mod] || 0) + 1;
    });

    const graficaModelos = Object.entries(conteoModelos)
      .map(([modelo, cantidad]) => ({ modelo, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 6);

    return { total, pendientes, asistieron, sinCita, graficaModelos };
  }, [citas]);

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
      <aside className="w-full md:w-72 bg-[#0b1120] text-slate-200 flex flex-col justify-between shrink-0">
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
        <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg md:text-xl font-extrabold text-slate-900">
              {MENU_LATERAL.find((m) => m.id === seccionActiva)?.label ||
                'CRM TOYOTA CUAUTITLÁN'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <span className="text-red-600 font-bold">Rol Activo:</span>
              <span className="font-bold text-slate-800">
                {perfilActivo} ({correoActivo.split('@')[0]})
              </span>
            </div>

            {permisos.puedeExportar && (
              <button
                type="button"
                onClick={exportarCsv}
                className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV
              </button>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busquedaGlobal}
                onChange={(e) => setBusquedaGlobal(e.target.value)}
                placeholder="Buscar placa, cliente..."
                className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl text-xs w-44 md:w-56 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="w-8 h-8 rounded-full bg-red-600 text-white font-bold text-xs flex items-center justify-center">
              TC
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
          {avisoOk && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{avisoOk}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl text-xs font-medium">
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

          {/* AGENDA DE CITAS + PASE QR */}
          {seccionActiva === 'agenda' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleCrearCita}
                  className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 space-y-4"
                >
                  <h2 className="text-base font-bold">Agendar Cita de Servicio</h2>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Nombre completo del cliente{' '}
                      <span className="text-red-600">*</span>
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Teléfono / WhatsApp{' '}
                        <span className="text-red-600">*</span>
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
                      <label className="block text-xs font-semibold mb-1">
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
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Modelo del vehículo{' '}
                        <span className="text-red-600">*</span>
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
                      <label className="block text-xs font-semibold mb-1">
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
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Tipo de servicio <span className="text-red-600">*</span>
                      </label>
                      <select
                        required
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
                      <label className="block text-xs font-semibold mb-1">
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
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Horario deseado (07:00 a 17:00 hrs){' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <select
                      required
                      value={fechaHora}
                      onChange={(e) => setFechaHora(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {HORARIOS_SERVICIO.map((h) => (
                        <option key={h} value={h}>
                          {h} hrs
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiereValet}
                      onChange={(e) => setRequiereValet(e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                    <span>
                      Requiere servicio de Valet <strong>(Sin costo)</strong>
                    </span>
                  </label>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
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

                  <button
                    type="submit"
                    disabled={guardandoCita}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg text-sm transition"
                  >
                    {guardandoCita
                      ? 'Guardando...'
                      : 'Generar Cita y Código QR'}
                  </button>
                </form>

                <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                  <h2 className="text-base font-bold mb-2">Pase QR del Cliente</h2>
                  {citaActualQR ? (
                    <div className="space-y-3 w-full">
                      <strong className="block text-sm text-slate-900">
                        {citaActualQR.cliente_nombre}
                      </strong>
                      <div className="text-xs font-semibold text-red-600">
                        {citaActualQR.tipo_servicio || ''} ·{' '}
                        {citaActualQR.modelo || ''}
                      </div>
                      <div className="text-xs text-slate-500">
                        {citaActualQR.fecha_cita
                          ? new Date(citaActualQR.fecha_cita).toLocaleString(
                              'es-MX',
                              { dateStyle: 'medium', timeStyle: 'short' }
                            )
                          : ''}
                      </div>
                      <div
                        ref={qrCanvasRef}
                        className="inline-flex p-3 bg-white border border-slate-200 rounded-xl"
                      >
                        <QRCodeCanvas
                          value={String(citaActualQR.id || '')}
                          size={190}
                          level="H"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={descargarQR}
                        className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold py-2.5 rounded-lg text-xs"
                      >
                        Descargar QR para WhatsApp
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Registra una cita o haz clic en &ldquo;Ver QR&rdquo; en la
                      tabla para visualizarlo aquí.
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-bold">
                    Monitor de Recepción y Citas
                  </h3>
                  <button
                    type="button"
                    onClick={cargarCitas}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`}
                    />
                    Actualizar
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4">Cliente / Contacto</th>
                        <th className="py-3 px-4">Vehículo / VIN</th>
                        <th className="py-3 px-4">Servicio / Valet</th>
                        <th className="py-3 px-4">Fecha y Hora</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4">QR</th>
                        {permisos.puedeBorrarCita && (
                          <th className="py-3 px-4 text-right">Acción</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {citasFiltradas.length === 0 ? (
                        <tr>
                          <td
                            colSpan={permisos.puedeBorrarCita ? 7 : 6}
                            className="py-6 text-center text-slate-400"
                          >
                            No hay citas registradas aún.
                          </td>
                        </tr>
                      ) : (
                        citasFiltradas.map((cita) => (
                          <tr key={cita.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <strong className="text-slate-900">
                                {cita.cliente_nombre}
                              </strong>
                              <div className="text-slate-500">
                                {cita.telefono || ''}{' '}
                                {cita.correo ? `· ${cita.correo}` : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <strong>{cita.modelo || 'N/A'}</strong>{' '}
                              {cita.placa ? `(${cita.placa})` : ''}
                              <div className="text-slate-500">
                                VIN: {cita.vin || 'No registrado'}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              {cita.tipo_servicio || 'General'}
                              <div
                                className={
                                  cita.requiere_valet
                                    ? 'text-red-600 font-semibold'
                                    : 'text-slate-400'
                                }
                              >
                                {cita.requiere_valet
                                  ? 'Con Valet (Sin costo)'
                                  : 'Sin Valet'}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              {cita.fecha_cita
                                ? new Date(cita.fecha_cita).toLocaleString(
                                    'es-MX',
                                    { dateStyle: 'medium', timeStyle: 'short' }
                                  )
                                : ''}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800">
                                {cita.estado || 'Pendiente'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => setCitaActualQR(cita)}
                                className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-md text-xs font-semibold"
                              >
                                Ver QR
                              </button>
                            </td>
                            {permisos.puedeBorrarCita && (
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => eliminarCita(cita.id)}
                                  className="inline-flex items-center gap-1 text-red-600 hover:bg-red-50 px-2 py-1 rounded-md font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Borrar
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* RECEPCIÓN QR / SIN CITA */}
          {seccionActiva === 'recepcion' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold">Recepción QR/Sin cita</h2>
                    <p className="text-xs text-slate-500">
                      Escanea el QR del cliente o busca por ID, teléfono o placa
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEscanerActivo((p) => !p)}
                    className="inline-flex items-center gap-1.5 bg-[#0b1120] text-white px-3 py-2 rounded-xl text-xs font-semibold"
                  >
                    <Camera className="w-4 h-4" />
                    {escanerActivo ? 'Cerrar cámara' : 'Cámara QR'}
                  </button>
                </div>

                {escanerActivo && (
                  <div className="border border-slate-200 rounded-xl p-2 bg-slate-50">
                    <div id="tc-qr-reader" />
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codigoManual}
                    onChange={(e) => setCodigoManual(e.target.value)}
                    placeholder="ID de cita, teléfono o placa"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => buscarCitaPorValor(codigoManual)}
                    className="bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-bold"
                  >
                    Buscar
                  </button>
                </div>

                {citaEncontrada && (
                  <div className="border border-slate-200 bg-slate-50 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-slate-700">
                        ID: {citaEncontrada.id}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border">
                        {citaEncontrada.estado || 'Pendiente'}
                      </span>
                    </div>
                    <p className="font-bold text-sm">
                      {citaEncontrada.cliente_nombre}
                    </p>
                    <p className="text-xs text-slate-600">
                      {citaEncontrada.modelo} · {citaEncontrada.tipo_servicio} ·
                      Tel: {citaEncontrada.telefono}
                    </p>
                    {permisos.puedeCambiarEstado && (
                      <div className="flex flex-wrap gap-2">
                        {ESTADOS_RECEPCION.filter((est) => est !== 'Pendiente').map(
                          (est) => (
                            <button
                              key={est}
                              type="button"
                              onClick={() =>
                                actualizarEstadoCita(citaEncontrada.id, est)
                              }
                              className="bg-[#0b1120] hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              {est}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleRegistrarSinCita}
                className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4"
              >
                <h2 className="text-base font-bold">Registro Sin Cita</h2>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nombre completo del cliente{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={walkInNombre}
                    onChange={(e) => setWalkInNombre(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Teléfono / WhatsApp{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={walkInTelefono}
                      onChange={(e) => setWalkInTelefono(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={walkInCorreo}
                      onChange={(e) => setWalkInCorreo(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Modelo del vehículo{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={walkInModelo}
                      onChange={(e) => setWalkInModelo(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Tipo de servicio
                    </label>
                    <select
                      value={walkInServicio}
                      onChange={(e) => setWalkInServicio(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="Mantenimiento">Mantenimiento</option>
                      <option value="Diagnóstico">Diagnóstico</option>
                      <option value="Reparación">Reparación</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={guardandoWalkIn}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg text-xs"
                >
                  {guardandoWalkIn ? 'Registrando...' : 'Registrar Sin Cita'}
                </button>
              </form>
            </div>
          )}

          {/* DASHBOARD GERENCIAL */}
          {seccionActiva === 'dashboard' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-400 uppercase">
                    Total de citas
                  </p>
                  <p className="text-3xl font-extrabold mt-1">{metricas.total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-400 uppercase">
                    Pendientes
                  </p>
                  <p className="text-3xl font-extrabold text-amber-600 mt-1">
                    {metricas.pendientes}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-400 uppercase">
                    En recepción / Asistió
                  </p>
                  <p className="text-3xl font-extrabold text-emerald-600 mt-1">
                    {metricas.asistieron}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-400 uppercase">
                    Sin cita
                  </p>
                  <p className="text-3xl font-extrabold text-red-600 mt-1">
                    {metricas.sinCita}
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-sm font-bold mb-3">
                  Citas por modelo registrado
                </h3>
                <div className="h-56 w-full">
                  {metricas.graficaModelos.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metricas.graficaModelos}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="modelo" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar
                          dataKey="cantidad"
                          fill="#c8102e"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Sin registros para graficar todavía
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center gap-3">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Citas registradas
                  </span>
                  <select
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                    className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="Todos">Todos los estados</option>
                    {ESTADOS_RECEPCION.map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4">Cliente</th>
                        <th className="py-3 px-4">Modelo</th>
                        <th className="py-3 px-4">Servicio</th>
                        <th className="py-3 px-4">Estado</th>
                        {permisos.puedeBorrarCita && (
                          <th className="py-3 px-4 text-right">Acción</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {citasFiltradas.length === 0 ? (
                        <tr>
                          <td
                            colSpan={permisos.puedeBorrarCita ? 5 : 4}
                            className="py-6 text-center text-slate-400"
                          >
                            No hay citas registradas.
                          </td>
                        </tr>
                      ) : (
                        citasFiltradas.map((cita) => (
                          <tr key={cita.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-bold">
                              {cita.cliente_nombre}
                            </td>
                            <td className="py-3 px-4">{cita.modelo}</td>
                            <td className="py-3 px-4">{cita.tipo_servicio}</td>
                            <td className="py-3 px-4">
                              {permisos.puedeCambiarEstado ? (
                                <select
                                  value={cita.estado || 'Pendiente'}
                                  onChange={(e) =>
                                    actualizarEstadoCita(cita.id, e.target.value)
                                  }
                                  className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white"
                                >
                                  {ESTADOS_RECEPCION.map((est) => (
                                    <option key={est} value={est}>
                                      {est}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span>{cita.estado || 'Pendiente'}</span>
                              )}
                            </td>
                            {permisos.puedeBorrarCita && (
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => eliminarCita(cita.id)}
                                  className="inline-flex items-center gap-1 text-red-600 hover:bg-red-50 px-2 py-1 rounded-md font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Borrar
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* INBOX OMNICANAL + HANSEI ACTIVO */}
          {seccionActiva === 'inbox' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-base font-bold">
                  Inbox Omnicanal · WhatsApp
                </h2>
                <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full font-semibold">
                  <Bot className="w-3.5 h-3.5" />
                  Hansei Activo
                </span>
              </div>

              <div className="bg-[#eae6df] rounded-xl p-4 min-h-[260px] max-h-[380px] overflow-y-auto space-y-3">
                {mensajesInbox.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    Aún no hay mensajes registrados en esta sesión.
                  </p>
                ) : (
                  mensajesInbox.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${
                        m.emisor === 'cliente' ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-3.5 py-2 text-xs ${
                          m.emisor === 'hansei'
                            ? 'bg-emerald-100 border border-emerald-300 text-slate-900'
                            : 'bg-[#d9fdd3] text-slate-900'
                        }`}
                      >
                        <div className="text-[10px] font-bold mb-0.5 text-slate-600">
                          {m.emisor === 'hansei'
                            ? 'Hansei · CRM TOYOTA CUAUTITLÁN'
                            : `Agente (${m.destino})`}
                        </div>
                        <p>{m.texto}</p>
                        <div className="text-[10px] text-slate-500 text-right mt-1">
                          {m.hora}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={enviarMensajeWhatsApp}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="tel"
                  value={telefonoDestino}
                  onChange={(e) => setTelefonoDestino(e.target.value)}
                  placeholder="Teléfono WhatsApp (opcional)"
                  className="sm:w-48 px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={mensajeNuevo}
                  onChange={(e) => setMensajeNuevo(e.target.value)}
                  placeholder="Escribe un mensaje para el cliente..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-xl text-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  Enviar
                </button>
              </form>
            </div>
          )}

          {/* EXPEDIENTE CLIENTES */}
          {seccionActiva === 'expedientes' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-base font-bold">
                Expediente de Clientes ({citasFiltradas.length})
              </h2>
              {citasFiltradas.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No hay clientes registrados todavía.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {citasFiltradas.map((c) => (
                    <div
                      key={c.id}
                      className="border border-slate-200 rounded-xl p-4 space-y-1 text-xs"
                    >
                      <p className="font-bold text-sm text-slate-900">
                        {c.cliente_nombre}
                      </p>
                      <p className="text-slate-600">Tel: {c.telefono || '—'}</p>
                      <p className="text-slate-600">
                        Correo: {c.correo || '—'}
                      </p>
                      <p className="text-slate-700">
                        Vehículo: <strong>{c.modelo || '—'}</strong>{' '}
                        {c.placa ? `(${c.placa})` : ''}
                      </p>
                      <p className="text-slate-600">
                        Servicio: {c.tipo_servicio || '—'} · Estado:{' '}
                        {c.estado || 'Pendiente'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AGENTES DE CITAS */}
          {seccionActiva === 'agentes' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-base font-bold">Agentes de Citas</h2>
              <p className="text-xs text-slate-600">
                Sesión actual: <strong>{correoActivo}</strong> · Perfil:{' '}
                <strong>{perfilActivo}</strong>.
              </p>
            </div>
          )}

          {/* N8N & WEBHOOKS */}
          {seccionActiva === 'webhooks' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 max-w-2xl text-xs">
              <h2 className="text-base font-bold">n8n &amp; Webhooks</h2>
              <p>
                <strong>Supabase URL:</strong> <code>{SUPABASE_URL}</code>
              </p>
              <p>
                <strong>Tabla principal:</strong> <code>public.citas</code>
              </p>
            </div>
          )}

          {/* PLANTILLAS MENSAJES */}
          {seccionActiva === 'plantillas' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 max-w-2xl text-xs">
              <h2 className="text-base font-bold">Plantillas Mensajes</h2>
              <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
                <p className="font-bold">Confirmación de cita de servicio</p>
                <p className="text-slate-600">
                  Su cita en CRM TOYOTA CUAUTITLÁN quedó registrada. Presente su
                  código QR en recepción.
                </p>
              </div>
            </div>
          )}

          {/* BITÁCORA & SEGURIDAD */}
          {seccionActiva === 'bitacora' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-base font-bold">Bitácora &amp; Seguridad</h2>
              {bitacora.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Sin movimientos registrados en esta sesión.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {bitacora.map((b) => (
                    <div
                      key={b.id}
                      className="py-2 flex justify-between gap-4"
                    >
                      <span>{b.accion}</span>
                      <span className="text-slate-400 shrink-0">
                        {b.usuario} · {b.hora}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REPORTES & EXPORTAR */}
          {seccionActiva === 'reportes' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-xl">
              <h2 className="text-base font-bold">Reportes &amp; Exportar</h2>
              <p className="text-xs text-slate-600">
                Descarga en CSV las citas registradas en la tabla{' '}
                <code>citas</code>.
              </p>
              <button
                type="button"
                onClick={exportarCsv}
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs"
              >
                <Download className="w-4 h-4" />
                Descargar Reporte (.CSV)
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}