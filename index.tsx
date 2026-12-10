import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  Droplets,
  Pill,
  Calendar,
  FileText,
  Receipt,
  Settings,
  Plus,
  Check,
  Clock,
  Users,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Trash2,
  Edit3,
  Upload,
  Eye,
  X,
  Phone,
  AlertCircle,
  Activity,
  Search,
  Shield,
  CheckCircle2,
  Circle,
  Stethoscope,
  Scale,
  ClipboardList,
  ArrowDownCircle,
  ArrowUpCircle,
  LayoutGrid,
  Delete,
  HeartPulse,
  Paperclip,
  UserCheck,
  Sparkles,
  Download,
  Bell,
  BellRing,
} from 'lucide-react';
import {
  ReportPeriodMode,
  getPeriodRange,
  filterByDateRange,
  downloadSectionPdf,
} from './src/pdfReport';

// ============================================================================
// 1. CONFIGURACIÓN DE API MYSQL + PHP
// ============================================================================
const API_BASE = './api';

const fetchSyncData = async () => {
  const res = await fetch(`${API_BASE}/sync.php`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Error al sincronizar con la base de datos');
  }
  return data;
};

const postRecordAction = async (body: Record<string, unknown>) => {
  const res = await fetch(`${API_BASE}/records.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Error al guardar en la base de datos');
  }
  return data;
};

// ============================================================================
// 2. CONSTANTES, DATOS INICIALES Y UTILIDADES
// ============================================================================
const DEFAULT_CAREGIVERS = [
  { name: 'María', role: 'Hija / Principal', pin: '1234', color: '#1C8A9E' },
  { name: 'Carlos', role: 'Hijo', pin: '2580', color: '#E68A3E' },
  { name: 'Ana', role: 'Cuidadora', pin: '0000', color: '#7C65B5' },
];

const DEFAULT_PATIENT = {
  fullName: 'Martín Gómez',
  age: '74 años',
  birthDate: '1952-04-18',
  bloodType: 'A+',
  weight: '72 kg',
  height: '1.70 m',
  allergies: 'Penicilina, Mariscos',
  diagnoses: 'Hipertensión Arterial, Diabetes Tipo 2 controlada',
  doctors: 'Dr. Ricardo Silva (Cardiólogo) - 0414-555-0192\nDra. Elena Rojas (Internista) - 0412-555-0831',
  emergencyContacts: 'María Gómez (Hija) - 0414-555-1234\nAmbulancia / Emergencias - 911',
  updatedBy: 'Sistema',
  updatedAt: new Date().toISOString(),
};

const LIQUID_TYPES = [
  { label: 'Agua', icon: '💧', defaultMl: 200 },
  { label: 'Jugo', icon: '🧃', defaultMl: 180 },
  { label: 'Sopa / Caldo', icon: '🥣', defaultMl: 250 },
  { label: 'Suero oral', icon: '🥤', defaultMl: 150 },
  { label: 'Té / Infusión', icon: '🍵', defaultMl: 200 },
  { label: 'Otro', icon: '🥛', defaultMl: 150 },
];

const SHIFT_SLOTS = [
  { id: 'manana', label: 'Mañana', range: '7:00 AM - 2:00 PM', bg: '#E0F2F7', accent: '#1C8A9E' },
  { id: 'tarde', label: 'Tarde', range: '2:00 PM - 9:00 PM', bg: '#FDF2DC', accent: '#D97706' },
  { id: 'noche', label: 'Noche', range: '9:00 PM - 7:00 AM', bg: '#EFE4F7', accent: '#7C3AED' },
];

const EXPENSE_CATEGORIES = [
  { id: 'Medicamentos', color: '#FDF2DC', text: '#B45309' },
  { id: 'Exámenes', color: '#E0F2F7', text: '#1C8A9E' },
  { id: 'Consultas', color: '#E1F7E3', text: '#15803D' },
  { id: 'Insumos / Otros', color: '#F5E1E1', text: '#BE123C' },
];

const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getCurrentTimeStr = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const formatTime12h = (timeStr?: string): string => {
  if (!timeStr) return '';
  const raw = String(timeStr).trim();
  if (/\b(am|pm)\b/i.test(raw)) return raw.toUpperCase();
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  const h24 = Number(match[1]);
  const mins = match[2];
  if (Number.isNaN(h24)) return raw;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins} ${period}`;
};

const formatTimeRange12h = (rangeStr?: string): string => {
  if (!rangeStr) return '';
  if (/\b(am|pm)\b/i.test(rangeStr)) return rangeStr;
  return String(rangeStr).replace(/\b(\d{1,2}:\d{2})\b/g, (m) => formatTime12h(m));
};

const Time12hInput = ({
  value,
  onChange,
  compact = false,
}: {
  value: string;
  onChange: (val: string) => void;
  compact?: boolean;
}) => {
  const match = String(value || '08:00').match(/^(\d{1,2}):(\d{2})/);
  const h24 = match ? Math.min(23, Math.max(0, Number(match[1]))) : 8;
  const mins = match ? match[2] : '00';
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  const emit = (nextH12: number, nextMin: string, nextPeriod: 'AM' | 'PM') => {
    let nextH24 = nextH12 % 12;
    if (nextPeriod === 'PM') nextH24 += 12;
    onChange(`${String(nextH24).padStart(2, '0')}:${nextMin}`);
  };

  return (
    <div className="flex items-center gap-1 w-full min-w-0">
      <select
        aria-label="Hora"
        value={h12}
        onChange={(e) => emit(Number(e.target.value), mins, period)}
        className={`bg-transparent font-extrabold text-slate-900 focus:outline-none cursor-pointer ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="font-extrabold text-slate-400">:</span>
      <select
        aria-label="Minutos"
        value={mins}
        onChange={(e) => emit(h12, e.target.value, period)}
        className={`bg-transparent font-extrabold text-slate-900 focus:outline-none cursor-pointer ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => emit(h12, mins, period === 'AM' ? 'PM' : 'AM')}
        className={`ml-auto px-2 py-1 rounded-lg font-extrabold shrink-0 transition active:scale-95 ${
          period === 'AM'
            ? 'bg-[#E0F2F7] text-[#1C8A9E]'
            : 'bg-[#FDF2DC] text-amber-800'
        } ${compact ? 'text-[10px]' : 'text-[11px]'}`}
      >
        {period}
      </button>
    </div>
  );
};

const formatAuditTime = (isoString) => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const today = getTodayStr();
    const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const time = d.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (dStr === today) return `Hoy • ${time}`;
    const dayMonth = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    return `${dayMonth} • ${time}`;
  } catch {
    return '';
  }
};

const formatDateFriendly = (dateStr) => {
  if (!dateStr) return '';
  if (dateStr === getTodayStr()) return 'Hoy';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
};

const getWeekDays = (baseDateStr) => {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const dayOfWeek = base.getDay(); // 0 domingo
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    const str = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return {
      dateStr: str,
      dayShort: dt.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
      dayNum: dt.getDate(),
      isToday: str === getTodayStr(),
    };
  });
};

// Compresión de imágenes y lectura de PDFs para almacenamiento seguro en Firestore
const processUploadedFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Archivo no válido'));
    const isPdf = file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
      return reject(new Error('Solo se permiten imágenes (JPG, PNG) o archivos PDF.'));
    }

    if (isPdf) {
      if (file.size > 650 * 1024) {
        return reject(new Error('El PDF supera los 650 KB. Comprímelo o sube una foto del documento.'));
      }
      const reader = new FileReader();
      reader.onload = () =>
        resolve({
          name: file.name,
          type: 'application/pdf',
          dataUrl: reader.result,
        });
      reader.onerror = () => reject(new Error('Error al leer el archivo PDF.'));
      reader.readAsDataURL(file);
      return;
    }

    // Comprimir imagen mediante canvas para sincronización rápida y ligera
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 900;
        let { width, height } = img;
        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.68);
        resolve({
          name: file.name,
          type: 'image/jpeg',
          dataUrl: compressed,
        });
      };
      img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
      img.src = String(e.target?.result || '');
    };
    reader.onerror = () => reject(new Error('Error al cargar la imagen.'));
    reader.readAsDataURL(file);
  });

// ============================================================================
// 3. COMPONENTES UI REUTILIZABLES (ESTÉTICA PASTEL MÉDICA)
// ============================================================================

const AuditBadge = ({ createdBy, createdAt }) => (
  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1.5">
    <UserCheck className="w-3 h-3 text-[#1C8A9E] shrink-0" />
    <span className="truncate">
      Registrado por <strong className="font-semibold text-slate-600">{createdBy || 'Familiar'}</strong> •{' '}
      {formatAuditTime(createdAt)}
    </span>
  </div>
);

const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-sm modal-sheet-enter">
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg border ${
          isError
            ? 'bg-[#FDF2F2] border-rose-200 text-rose-800'
            : 'bg-[#111827] border-slate-800 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-[#4FD1C5] shrink-0" />
        )}
        <p className="text-sm font-medium flex-1">{toast.message}</p>
        <button onClick={onClose} className="p-1 opacity-70 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const ConfirmModal = ({ config, onCancel }) => {
  if (!config) return null;
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 modal-backdrop-enter">
      <div className="bg-white rounded-3xl p-6 w-full max-w-xs shadow-2xl border border-slate-100 modal-sheet-enter">
        <h3 className="text-lg font-bold text-slate-900 mb-2">{config.title}</h3>
        <p className="text-sm text-slate-500 mb-6 leading-relaxed">{config.message}</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-semibold text-sm active:scale-95 transition"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              config.onConfirm();
              onCancel();
            }}
            className="flex-1 py-3 rounded-2xl bg-rose-500 text-white font-semibold text-sm shadow-sm active:scale-95 transition"
          >
            {config.confirmText || 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
};

const FileViewerModal = ({ file, onClose }) => {
  if (!file) return null;
  const isPdf = file.type === 'application/pdf';
  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex flex-col modal-backdrop-enter">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-900 text-white border-b border-white/10">
        <div className="min-w-0 pr-4">
          <p className="text-sm font-semibold truncate">{file.name || 'Documento adjunto'}</p>
          <p className="text-xs text-slate-400">{isPdf ? 'Documento PDF completo' : 'Imagen completa'}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={file.dataUrl}
            download={file.name || (isPdf ? 'documento.pdf' : 'imagen.png')}
            className="px-3.5 py-2 rounded-xl bg-[#1C8A9E] hover:bg-[#177789] text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar
          </a>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="Cerrar visor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto flex items-center justify-center p-2 sm:p-4">
        {isPdf ? (
          <iframe
            src={file.dataUrl}
            title={file.name || 'Documento PDF'}
            className="w-full h-full min-h-[78vh] max-w-4xl rounded-2xl bg-white shadow-2xl"
          />
        ) : (
          <img
            src={file.dataUrl}
            alt={file.name || 'Imagen adjunta'}
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain"
          />
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. PANTALLA DE ACCESO POR PIN DE 4 DÍGITOS
// ============================================================================
const PinLoginScreen = ({ caregivers, onLogin, loading }) => {
  const [pin, setPin] = useState('');
  const [errorShake, setErrorShake] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [showHint, setShowHint] = useState(false);

  const handleDigit = (digit) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setErrorText('');

    if (nextPin.length === 4) {
      const matched = caregivers.find((c) => String(c.pin) === nextPin);
      if (matched) {
        setTimeout(() => onLogin(matched), 120);
      } else {
        setErrorShake(true);
        setErrorText('PIN no reconocido. Intenta de nuevo.');
        setTimeout(() => {
          setPin('');
          setErrorShake(false);
        }, 550);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorText('');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md min-h-screen sm:min-h-[820px] sm:rounded-[40px] bg-white sm:shadow-2xl sm:border sm:border-slate-100 flex flex-col justify-between px-7 py-10">
        {/* Header */}
        <div className="text-center mt-2">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-[#E0F2F7] flex items-center justify-center mb-5 shadow-xs">
            <HeartPulse className="w-8 h-8 text-[#1C8A9E]" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#1C8A9E] mb-1">
            CuidaFamilia
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Acceso de Cuidadores
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            Ingresa tu PIN personal de 4 dígitos
          </p>
        </div>

        {/* Indicador de 4 dígitos */}
        <div className="my-6 flex flex-col items-center">
          <div
            className={`flex items-center justify-center gap-4 ${
              errorShake ? 'animate-bounce' : ''
            }`}
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all duration-150 ${
                    filled
                      ? 'bg-[#E0F2F7] border-[#1C8A9E] scale-105'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full transition-all ${
                      filled ? 'bg-[#1C8A9E] scale-100' : 'bg-transparent scale-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="h-6 mt-3 flex items-center justify-center">
            {errorText ? (
              <span className="text-xs font-semibold text-rose-500">{errorText}</span>
            ) : loading ? (
              <span className="text-xs text-slate-400">Sincronizando cuidadores...</span>
            ) : null}
          </div>
        </div>

        {/* Teclado numérico */}
        <div className="grid grid-cols-3 gap-3.5 max-w-[300px] mx-auto w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              disabled={loading}
              className="h-16 rounded-2xl bg-[#F8FAFC] hover:bg-[#E0F2F7]/60 active:bg-[#1C8A9E] active:text-white text-2xl font-bold text-slate-800 transition-all active:scale-95 border border-slate-100"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowHint((s) => !s)}
            className="h-16 rounded-2xl bg-transparent text-xs font-semibold text-[#1C8A9E] hover:bg-[#E0F2F7]/40 transition flex flex-col items-center justify-center"
          >
            <Shield className="w-4 h-4 mb-0.5" />
            PINs
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            disabled={loading}
            className="h-16 rounded-2xl bg-[#F8FAFC] hover:bg-[#E0F2F7]/60 active:bg-[#1C8A9E] active:text-white text-2xl font-bold text-slate-800 transition-all active:scale-95 border border-slate-100"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-[#F5E1E1]/60 hover:bg-[#F5E1E1] text-rose-600 flex items-center justify-center transition active:scale-95"
            aria-label="Borrar dígito"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        {/* Ayuda discreta con cuidadores registrados */}
        <div className="mt-6">
          {showHint && (
            <div className="bg-[#F8FAFC] border border-slate-100 rounded-2xl p-3.5 text-xs text-slate-600">
              <p className="font-bold text-slate-800 mb-2">Cuidadores activos (toca para ingresar):</p>
              <div className="flex flex-wrap gap-2">
                {caregivers.map((c) => (
                  <button
                    key={c.id || c.pin}
                    type="button"
                    onClick={() => onLogin(c)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#1C8A9E] flex items-center gap-1.5 font-medium text-slate-700"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: c.color || '#1C8A9E' }}
                    />
                    {c.name}: <strong className="text-[#1C8A9E]">{c.pin}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. APLICACIÓN PRINCIPAL
// ============================================================================
export default function App() {
  // Cuidador activo por PIN y estado de sincronización con MySQL
  const [activeCaregiver, setActiveCaregiver] = useState(null);
  const [loadingCloud, setLoadingCloud] = useState(true);

  // Datos sincronizados con la base de datos MySQL
  const [caregivers, setCaregivers] = useState([]);
  const [liquids, setLiquids] = useState([]);
  const [medications, setMedications] = useState([]);
  const [medSchedules, setMedSchedules] = useState([]);
  const [exams, setExams] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [patient, setPatient] = useState(DEFAULT_PATIENT);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Navegación y UI global
  const [activeTab, setActiveTab] = useState('home'); // home | liquids | meds | shifts | more | exams | history | invoices | settings
  const [navDirection, setNavDirection] = useState<'forward' | 'backward' | 'fade'>('fade');
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showQuickDockMenu, setShowQuickDockMenu] = useState(false);

  const mainScrollRef = useRef<HTMLElement | null>(null);
  const syncErrorShownRef = useRef(false);
  const notifiedMedsRef = useRef<Set<string>>(new Set());

  const TAB_ORDER: Record<string, number> = {
    home: 0,
    liquids: 1,
    meds: 2,
    shifts: 3,
    more: 4,
    exams: 5,
    history: 5,
    invoices: 5,
    settings: 5,
  };

  const navigateToTab = (nextTab: string) => {
    if (nextTab === activeTab) return;
    const currentOrder = TAB_ORDER[activeTab] ?? 0;
    const nextOrder = TAB_ORDER[nextTab] ?? 0;
    if (nextOrder > currentOrder) {
      setNavDirection('forward');
    } else if (nextOrder < currentOrder) {
      setNavDirection('backward');
    } else {
      setNavDirection('fade');
    }
    setActiveTab(nextTab);
    setShowQuickDockMenu(false);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  };

  // --------------------------------------------------------------------------
  // SINCRONIZACIÓN CON BASE DE DATOS MYSQL (CARGA INICIAL + POLLING CADA 6s)
  // --------------------------------------------------------------------------
  const syncFromServer = async (showLoader = false) => {
    if (showLoader) setLoadingCloud(true);
    try {
      const data = await fetchSyncData();
      setCaregivers(Array.isArray(data.caregivers) ? data.caregivers : []);
      setLiquids(
        (Array.isArray(data.liquids) ? data.liquids : []).sort((a, b) =>
          (b.timestampKey || b.createdAt || '').localeCompare(a.timestampKey || a.createdAt || '')
        )
      );
      setMedications(
        (Array.isArray(data.medications) ? data.medications : []).sort((a, b) =>
          (b.timestampKey || b.createdAt || '').localeCompare(a.timestampKey || a.createdAt || '')
        )
      );
      setMedSchedules(Array.isArray(data.medSchedules) ? data.medSchedules : []);
      setExams(
        (Array.isArray(data.exams) ? data.exams : []).sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        )
      );
      setShifts(Array.isArray(data.shifts) ? data.shifts : []);
      setInvoices(
        (Array.isArray(data.invoices) ? data.invoices : []).sort((a, b) =>
          (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || '')
        )
      );
      if (data.patient) setPatient(data.patient);
      syncErrorShownRef.current = false;
    } catch (err) {
      console.error('Error sincronizando con MySQL:', err);
      if (!syncErrorShownRef.current) {
        syncErrorShownRef.current = true;
        setCaregivers((prev) =>
          prev.length > 0 ? prev : DEFAULT_CAREGIVERS.map((c, idx) => ({ ...c, id: `local-${idx}` }))
        );
        showToast('Sin conexión con la base de datos MySQL. Revisa api/config.php.', 'error');
      }
    } finally {
      if (showLoader) setLoadingCloud(false);
    }
  };

  useEffect(() => {
    syncFromServer(true);
    const interval = setInterval(() => {
      syncFromServer(false);
    }, 6000);
    const clockInterval = setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => {
      clearInterval(interval);
      clearInterval(clockInterval);
    };
  }, []);

  // Cálculos derivados para el Dashboard y Balance Hídrico diario
  const todayStr = getTodayStr();

  const timeToMins = (t: string) => {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  // Agenda diaria de medicamentos programados y detección de tomas próximas / atrasadas
  const todayMedAgenda = useMemo(() => {
    const now = new Date(nowTick);
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const todayTaken = medications.filter((m) => m.date === todayStr);
    const list: any[] = [];

    medSchedules.forEach((sch) => {
      const times = Array.isArray(sch.times) ? sch.times : [];
      times.forEach((timeStr: string) => {
        const targetMins = timeToMins(timeStr);
        const matchedTake = todayTaken.find(
          (m) =>
            (m.scheduleId === sch.id && m.scheduledTime === timeStr) ||
            (m.name?.toLowerCase() === sch.name?.toLowerCase() &&
              Math.abs(timeToMins(m.time) - targetMins) <= 75)
        );
        const diffMins = targetMins - currentMins;
        let status: 'taken' | 'upcoming' | 'overdue' | 'pending' = 'pending';
        if (matchedTake) {
          status = 'taken';
        } else if (diffMins >= -15 && diffMins <= 30) {
          status = 'upcoming';
        } else if (diffMins < -15) {
          status = 'overdue';
        }

        list.push({
          key: `${sch.id}-${timeStr}`,
          scheduleId: sch.id,
          name: sch.name,
          dose: sch.dose,
          notes: sch.notes || '',
          timeStr,
          diffMins,
          status,
          takenRecord: matchedTake || null,
        });
      });
    });

    return list.sort((a, b) => a.timeStr.localeCompare(b.timeStr));
  }, [medSchedules, medications, todayStr, nowTick]);

  const upcomingMedAlerts = useMemo(
    () => todayMedAgenda.filter((item) => item.status === 'upcoming' || item.status === 'overdue'),
    [todayMedAgenda]
  );

  // Disparar notificación nativa del navegador si hay permiso y se aproxima una toma
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    upcomingMedAlerts.forEach((item) => {
      if (item.status !== 'upcoming') return;
      const notifKey = `${todayStr}_${item.scheduleId}_${item.timeStr}`;
      if (notifiedMedsRef.current.has(notifKey)) return;
      notifiedMedsRef.current.add(notifKey);
      const minsLabel =
        item.diffMins > 0
          ? `En ${item.diffMins} min (${formatTime12h(item.timeStr)})`
          : item.diffMins === 0
          ? `¡Es ahora (${formatTime12h(item.timeStr)})!`
          : `Hace ${Math.abs(item.diffMins)} min (${formatTime12h(item.timeStr)})`;
      try {
        new Notification(`💊 Medicamento próximo: ${item.name}`, {
          body: `${item.dose} • ${minsLabel}`,
        });
      } catch {
        // Algunos navegadores móviles requieren ServiceWorker para Notification constructor
      }
    });
  }, [upcomingMedAlerts, todayStr]);
  const todayFluidStats = useMemo(() => {
    const todays = liquids.filter((l) => l.date === todayStr);
    const intake = todays
      .filter((l) => l.category === 'ingesta')
      .reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
    const output = todays
      .filter((l) => l.category === 'drenaje')
      .reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
    return { intake, output, balance: intake - output, count: todays.length };
  }, [liquids, todayStr]);

  const { currentShiftInfo, nextShiftInfo } = useMemo(() => {
    const now = new Date(nowTick);
    const hour = now.getHours();

    const toDateStr = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toDateStr(yesterday);

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = toDateStr(tomorrow);

    let currSlotId = 'manana';
    let currDateStr = todayStr;
    let startedYesterday = false;

    let nextSlotId = 'tarde';
    let nextDateStr = todayStr;
    let nextDayLabel = 'Hoy';

    if (hour < 7) {
      // Entre 12:00 AM y 6:59 AM sigue corriendo el turno Noche que comenz� ayer a las 9:00 PM
      currSlotId = 'noche';
      currDateStr = yesterdayStr;
      startedYesterday = true;

      nextSlotId = 'manana';
      nextDateStr = todayStr;
      nextDayLabel = 'Hoy';
    } else if (hour < 14) {
      currSlotId = 'manana';
      currDateStr = todayStr;

      nextSlotId = 'tarde';
      nextDateStr = todayStr;
      nextDayLabel = 'Hoy';
    } else if (hour < 21) {
      currSlotId = 'tarde';
      currDateStr = todayStr;

      nextSlotId = 'noche';
      nextDateStr = todayStr;
      nextDayLabel = 'Hoy';
    } else {
      currSlotId = 'noche';
      currDateStr = todayStr;

      nextSlotId = 'manana';
      nextDateStr = tomorrowStr;
      nextDayLabel = 'Ma�ana';
    }

    const currMeta = SHIFT_SLOTS.find((s) => s.id === currSlotId);
    const currAssigned = shifts.find((s) => s.date === currDateStr && s.slotId === currSlotId);

    const nextMeta = SHIFT_SLOTS.find((s) => s.id === nextSlotId);
    const nextAssigned = shifts.find((s) => s.date === nextDateStr && s.slotId === nextSlotId);

    return {
      currentShiftInfo: {
        slotMeta: currMeta,
        assigned: currAssigned,
        shiftDate: currDateStr,
        startedYesterday,
      },
      nextShiftInfo: {
        slotMeta: nextMeta,
        assigned: nextAssigned,
        shiftDate: nextDateStr,
        dayLabel: nextDayLabel,
      },
    };
  }, [shifts, todayStr, nowTick]);

  const pendingExamsCount = useMemo(
    () => exams.filter((e) => e.status !== 'realizado').length,
    [exams]
  );

  // Operaciones CRUD genéricas con trazabilidad automática hacia MySQL
  const addRecord = async (collectionName, payload, successMsg) => {
    const record = {
      ...payload,
      createdBy: activeCaregiver?.name || 'Familiar',
      createdById: activeCaregiver?.id || 'local',
      createdAt: new Date().toISOString(),
    };
    try {
      const res = await postRecordAction({
        action: 'add',
        collection: collectionName,
        payload: record,
      });
      const savedItem = res.record || { ...record, id: `tmp-${Date.now()}` };
      if (collectionName === 'liquids') setLiquids((p) => [savedItem, ...p]);
      if (collectionName === 'medications') setMedications((p) => [savedItem, ...p]);
      if (collectionName === 'med_schedules') setMedSchedules((p) => [savedItem, ...p]);
      if (collectionName === 'exams') setExams((p) => [savedItem, ...p]);
      if (collectionName === 'shifts') setShifts((p) => [savedItem, ...p]);
      if (collectionName === 'invoices') setInvoices((p) => [savedItem, ...p]);
      if (collectionName === 'caregivers') setCaregivers((p) => [...p, savedItem]);
      if (successMsg) showToast(successMsg);
      return true;
    } catch (err) {
      console.error(err);
      showToast('No se pudo guardar el registro. Intenta de nuevo.', 'error');
      return false;
    }
  };

  const updateRecord = async (collectionName, id, updates, successMsg) => {
    const payload = {
      ...updates,
      updatedBy: activeCaregiver?.name || 'Familiar',
      updatedAt: new Date().toISOString(),
    };
    try {
      const res = await postRecordAction({
        action: 'update',
        collection: collectionName,
        id,
        payload,
      });
      const updatedItem = res.record;
      const updater = (prev) =>
        prev.map((item) => (item.id === id ? updatedItem || { ...item, ...payload } : item));
      if (collectionName === 'liquids') setLiquids(updater);
      if (collectionName === 'medications') setMedications(updater);
      if (collectionName === 'med_schedules') setMedSchedules(updater);
      if (collectionName === 'exams') setExams(updater);
      if (collectionName === 'shifts') setShifts(updater);
      if (collectionName === 'invoices') setInvoices(updater);
      if (collectionName === 'caregivers') setCaregivers(updater);
      if (successMsg) showToast(successMsg);
      return true;
    } catch (err) {
      console.error(err);
      showToast('Error al actualizar el registro.', 'error');
      return false;
    }
  };

  const deleteRecord = async (collectionName, id, successMsg) => {
    try {
      await postRecordAction({
        action: 'delete',
        collection: collectionName,
        id,
      });
      const remover = (prev) => prev.filter((item) => item.id !== id);
      if (collectionName === 'liquids') setLiquids(remover);
      if (collectionName === 'medications') setMedications(remover);
      if (collectionName === 'med_schedules') setMedSchedules(remover);
      if (collectionName === 'exams') setExams(remover);
      if (collectionName === 'shifts') setShifts(remover);
      if (collectionName === 'invoices') setInvoices(remover);
      if (collectionName === 'caregivers') setCaregivers(remover);
      if (successMsg) showToast(successMsg);
    } catch (err) {
      console.error(err);
      showToast('No se pudo eliminar el elemento.', 'error');
    }
  };

  const handleAddCaregiver = async (cg) => {
    const duplicate = caregivers.some((c) => String(c.pin) === String(cg.pin));
    if (duplicate) {
      showToast('Ese PIN ya está en uso por otro familiar.', 'error');
      return false;
    }
    return addRecord('caregivers', cg, `Cuidador ${cg.name} agregado`);
  };

  const handleUpdateCaregiver = async (id, cg) => {
    const duplicate = caregivers.some(
      (c) => c.id !== id && String(c.pin) === String(cg.pin)
    );
    if (duplicate) {
      showToast('Ese PIN ya pertenece a otro cuidador.', 'error');
      return false;
    }
    const ok = await updateRecord('caregivers', id, cg, 'Datos del cuidador actualizados');
    if (ok && activeCaregiver?.id === id) {
      setActiveCaregiver((prev) => ({ ...prev, ...cg }));
    }
    return ok;
  };

  const handleDeleteCaregiver = (cg) => {
    if (caregivers.length <= 1) {
      showToast('Debe existir al menos un cuidador autorizado.', 'error');
      return;
    }
    setConfirmModal({
      title: `Eliminar a ${cg.name}`,
      message: 'Esta persona ya no podrá ingresar con su PIN.',
      onConfirm: async () => {
        await deleteRecord('caregivers', cg.id, 'Cuidador eliminado');
        if (activeCaregiver?.id === cg.id) {
          setActiveCaregiver(null);
        }
      },
    });
  };

  const resetAllData = async () => {
    try {
      const res = await postRecordAction({
        action: 'reset_all',
        updatedBy: activeCaregiver?.name || 'Familiar',
      });
      setLiquids([]);
      setMedications([]);
      setMedSchedules([]);
      setExams([]);
      setShifts([]);
      setInvoices([]);
      if (res.patient) setPatient(res.patient);
      showToast('Todos los datos fueron restablecidos a 0');
      return true;
    } catch (err) {
      console.error(err);
      showToast('No se pudieron restablecer los datos.', 'error');
      return false;
    }
  };

  // Si no ha ingresado PIN, mostrar pantalla de acceso numérico
  if (!activeCaregiver) {
    return (
      <PinLoginScreen
        caregivers={caregivers}
        onLogin={(cg) => {
          setActiveCaregiver(cg);
          showToast(`Bienvenido/a, ${cg.name}`);
        }}
        loading={loadingCloud}
      />
    );
  }

  // Determinar si estamos en una sub-pantalla del menú "Más"
  const isSubScreen = ['exams', 'history', 'invoices'].includes(activeTab);

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex justify-center font-sans text-slate-900">
      <div className="w-full max-w-md min-h-screen bg-white sm:my-4 sm:min-h-[840px] sm:rounded-[38px] sm:shadow-2xl sm:border sm:border-slate-100 flex flex-col relative overflow-hidden">
        {/* Notificaciones y Modales Globales */}
        <Toast toast={toast} onClose={() => setToast(null)} />
        <ConfirmModal config={confirmModal} onCancel={() => setConfirmModal(null)} />
        <FileViewerModal file={viewingFile} onClose={() => setViewingFile(null)} />

        {/* Contenido Principal con transición suave y direccional */}
        <main ref={mainScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden pb-44 px-5 pt-6">
          <div
            key={activeTab}
            className={
              navDirection === 'forward'
                ? 'page-enter-forward'
                : navDirection === 'backward'
                ? 'page-enter-backward'
                : 'page-enter-fade'
            }
          >
          {activeTab === 'home' && (
            <HomeView
              activeCaregiver={activeCaregiver}
              patient={patient}
              todayFluidStats={todayFluidStats}
              currentShiftInfo={currentShiftInfo}
              nextShiftInfo={nextShiftInfo}
              medications={medications}
              upcomingMedAlerts={upcomingMedAlerts}
              onQuickTakeMed={(item) =>
                addRecord(
                  'medications',
                  {
                    name: item.name,
                    dose: item.dose,
                    date: getTodayStr(),
                    time: getCurrentTimeStr(),
                    notes: item.notes || `Toma programada (${formatTime12h(item.timeStr)})`,
                    scheduleId: item.scheduleId,
                    scheduledTime: item.timeStr,
                    timestampKey: `${getTodayStr()}T${getCurrentTimeStr()}`,
                  },
                  `${item.name} marcado como tomado`
                )
              }
              exams={exams}
              pendingExamsCount={pendingExamsCount}
              globalSearch={globalSearch}
              setGlobalSearch={setGlobalSearch}
              onNavigate={navigateToTab}
              onSwitchUser={() => setActiveCaregiver(null)}
            />
          )}

          {activeTab === 'liquids' && (
            <LiquidsView
              liquids={liquids}
              todayFluidStats={todayFluidStats}
              patientName={patient?.fullName}
              onAdd={(data) => addRecord('liquids', data, 'Registro hídrico guardado')}
              onUpdate={(id, data) => updateRecord('liquids', id, data, 'Registro hídrico actualizado')}
              onDelete={(id) =>
                setConfirmModal({
                  title: 'Eliminar registro',
                  message: '¿Seguro que deseas borrar este movimiento de líquidos?',
                  onConfirm: () => deleteRecord('liquids', id, 'Registro eliminado'),
                })
              }
            />
          )}

          {activeTab === 'meds' && (
            <MedicationsView
              medications={medications}
              medSchedules={medSchedules}
              todayMedAgenda={todayMedAgenda}
              upcomingMedAlerts={upcomingMedAlerts}
              patientName={patient?.fullName}
              onAdd={(data) => addRecord('medications', data, 'Toma de medicamento registrada')}
              onUpdate={(id, data) => updateRecord('medications', id, data, 'Toma actualizada')}
              onDelete={(id) =>
                setConfirmModal({
                  title: 'Eliminar toma',
                  message: '¿Deseas eliminar este registro de medicamento?',
                  onConfirm: () => deleteRecord('medications', id, 'Toma eliminada'),
                })
              }
              onAddSchedule={(data) =>
                addRecord('med_schedules', data, 'Medicamento programado en la agenda')
              }
              onUpdateSchedule={(id, data) =>
                updateRecord('med_schedules', id, data, 'Horario de medicamento actualizado')
              }
              onDeleteSchedule={(id) =>
                setConfirmModal({
                  title: 'Eliminar medicamento programado',
                  message: 'Se quitará este medicamento y sus horarios de la agenda diaria.',
                  onConfirm: () => deleteRecord('med_schedules', id, 'Medicamento programado eliminado'),
                })
              }
            />
          )}

          {activeTab === 'shifts' && (
            <ShiftsView
              shifts={shifts}
              caregivers={caregivers}
              activeCaregiver={activeCaregiver}
              patientName={patient?.fullName}
              onAssign={async (date, slotId, slotLabel, range) => {
                const existing = shifts.find((s) => s.date === date && s.slotId === slotId);
                if (existing) {
                  await updateRecord(
                    'shifts',
                    existing.id,
                    {
                      caregiverName: activeCaregiver.name,
                      caregiverColor: activeCaregiver.color || '#1C8A9E',
                    },
                    `Turno asignado a ${activeCaregiver.name}`
                  );
                } else {
                  await addRecord(
                    'shifts',
                    {
                      date,
                      slotId,
                      slotLabel,
                      range,
                      caregiverName: activeCaregiver.name,
                      caregiverColor: activeCaregiver.color || '#1C8A9E',
                    },
                    `Turno tomado por ${activeCaregiver.name}`
                  );
                }
              }}
              onRelease={(shiftId) =>
                deleteRecord('shifts', shiftId, 'Turno liberado correctamente')
              }
              onUpdate={(id, data) => updateRecord('shifts', id, data, 'Turno actualizado')}
              onAddCustom={(data) => addRecord('shifts', data, 'Turno personalizado agregado')}
            />
          )}

          {activeTab === 'more' && (
            <MoreMenuView
              activeCaregiver={activeCaregiver}
              pendingExamsCount={pendingExamsCount}
              invoices={invoices}
              caregivers={caregivers}
              dataCounts={{
                liquids: liquids.length,
                medications: medications.length,
                exams: exams.length,
                shifts: shifts.length,
                invoices: invoices.length,
              }}
              medSchedules={medSchedules}
              onAddSchedule={(data) =>
                addRecord('med_schedules', data, 'Medicamento programado en la agenda')
              }
              onUpdateSchedule={(id, data) =>
                updateRecord('med_schedules', id, data, 'Horario de medicamento actualizado')
              }
              onDeleteSchedule={(id) =>
                setConfirmModal({
                  title: 'Eliminar medicamento programado',
                  message: 'Se quitará este medicamento y sus horarios de la agenda diaria.',
                  onConfirm: () => deleteRecord('med_schedules', id, 'Medicamento programado eliminado'),
                })
              }
              onResetAll={resetAllData}
              onAddCaregiver={handleAddCaregiver}
              onUpdateCaregiver={handleUpdateCaregiver}
              onDeleteCaregiver={handleDeleteCaregiver}
              onNavigate={navigateToTab}
              onSwitchUser={() => setActiveCaregiver(null)}
            />
          )}

          {activeTab === 'exams' && (
            <ExamsView
              exams={exams}
              patientName={patient?.fullName}
              onBack={() => navigateToTab('more')}
              onAdd={(data) => addRecord('exams', data, 'Examen médico agregado')}
              onUpdate={(id, data) => updateRecord('exams', id, data, 'Examen actualizado')}
              onToggleStatus={(exam) =>
                updateRecord(
                  'exams',
                  exam.id,
                  { status: exam.status === 'realizado' ? 'pendiente' : 'realizado' },
                  exam.status === 'realizado' ? 'Marcado como pendiente' : 'Examen marcado como realizado'
                )
              }
              onAttachFile={async (exam, file) => {
                try {
                  const processed = await processUploadedFile(file);
                  await updateRecord('exams', exam.id, { attachment: processed }, 'Resultado adjuntado');
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
              onViewFile={setViewingFile}
              onDelete={(id) =>
                setConfirmModal({
                  title: 'Eliminar examen',
                  message: '¿Seguro que deseas eliminar este examen y su archivo adjunto?',
                  onConfirm: () => deleteRecord('exams', id, 'Examen eliminado'),
                })
              }
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              patient={patient}
              onBack={() => navigateToTab('more')}
              onSave={async (updated) => {
                const payload = {
                  ...updated,
                  updatedBy: activeCaregiver.name,
                  updatedAt: new Date().toISOString(),
                };
                try {
                  const res = await postRecordAction({
                    action: 'save_patient',
                    payload,
                  });
                  setPatient(res.patient || payload);
                  showToast('Historia médica actualizada');
                  return true;
                } catch {
                  showToast('Error al guardar la ficha médica', 'error');
                  return false;
                }
              }}
            />
          )}

          {activeTab === 'invoices' && (
            <InvoicesView
              invoices={invoices}
              patientName={patient?.fullName}
              onBack={() => navigateToTab('more')}
              onAdd={async (data, file) => {
                let attachment = null;
                if (file) {
                  try {
                    attachment = await processUploadedFile(file);
                  } catch (err) {
                    showToast(err.message, 'error');
                    return false;
                  }
                }
                return addRecord('invoices', { ...data, attachment }, 'Gasto registrado correctamente');
              }}
              onUpdate={(id, data) => updateRecord('invoices', id, data, 'Factura actualizada')}
              onViewFile={setViewingFile}
              onDelete={(id) =>
                setConfirmModal({
                  title: 'Eliminar factura',
                  message: '¿Deseas eliminar este comprobante del control de gastos?',
                  onConfirm: () => deleteRecord('invoices', id, 'Factura eliminada'),
                })
              }
            />
          )}
          </div>
        </main>

        {/* Barra de Navegación Inferior Flotante (estilo buscador + botón central +) */}
        <div className="fixed sm:absolute bottom-3.5 left-3.5 right-3.5 max-w-[420px] mx-auto z-30 space-y-2">
          {/* Menú rápido del botón central + */}
          {showQuickDockMenu && (
            <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-xl p-3 grid grid-cols-2 gap-2 modal-sheet-enter">
              {[
                { label: 'Medicamento', sub: 'Registrar toma', icon: Pill, tab: 'meds', bg: 'bg-[#FDF2DC]', color: 'text-amber-800' },
                { label: 'Líquidos', sub: 'Ingesta / drenaje', icon: Droplets, tab: 'liquids', bg: 'bg-[#E0F2F7]', color: 'text-[#1C8A9E]' },
                { label: 'Examen', sub: 'Agregar estudio', icon: ClipboardList, tab: 'exams', bg: 'bg-[#E1F7E3]', color: 'text-emerald-700' },
                { label: 'Turnos', sub: 'Cuidado familiar', icon: Calendar, tab: 'shifts', bg: 'bg-[#EFE4F7]', color: 'text-violet-700' },
              ].map((act) => {
                const ActIcon = act.icon;
                return (
                  <button
                    key={act.tab}
                    type="button"
                    onClick={() => navigateToTab(act.tab)}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-left transition active:scale-95"
                  >
                    <span className={`w-9 h-9 rounded-xl ${act.bg} ${act.color} flex items-center justify-center shrink-0`}>
                      <ActIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{act.label}</p>
                      <p className="text-[10px] text-slate-500 truncate">{act.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Resultados rápidos si se busca desde otra pestaña */}
          {globalSearch.trim() !== '' && activeTab !== 'home' && (
            <div className="rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-xl p-3 max-h-48 overflow-y-auto space-y-1.5 modal-sheet-enter">
              <p className="text-[10px] font-extrabold uppercase text-slate-400 px-1">
                Resultados rápidos
              </p>
              {medications
                .filter((m: any) =>
                  `${m.name} ${m.dose}`.toLowerCase().includes(globalSearch.toLowerCase())
                )
                .slice(0, 3)
                .map((m: any) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setGlobalSearch('');
                      navigateToTab('meds');
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-[#E0F2F7]/50 text-left text-xs"
                  >
                    <span className="font-bold text-slate-800 truncate">💊 {m.name}</span>
                    <span className="text-[11px] font-semibold text-[#1C8A9E] shrink-0 ml-2">{m.dose}</span>
                  </button>
                ))}
              {exams
                .filter((ex: any) =>
                  `${ex.name} ${ex.notes || ''}`.toLowerCase().includes(globalSearch.toLowerCase())
                )
                .slice(0, 3)
                .map((ex: any) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setGlobalSearch('');
                      navigateToTab('exams');
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-[#E0F2F7]/50 text-left text-xs"
                  >
                    <span className="font-bold text-slate-800 truncate">📋 {ex.name}</span>
                    <span className="text-[10px] font-bold uppercase text-slate-500 shrink-0 ml-2">{ex.status}</span>
                  </button>
                ))}
            </div>
          )}

          <nav className="rounded-[32px] bg-[#F8FAFB]/95 backdrop-blur-xl border border-white shadow-[0_14px_36px_-8px_rgba(15,23,42,0.16)] px-3.5 pt-3 pb-2.5 space-y-2.5">
            {/* Buscador superior dentro de la barra flotante */}
            <div className="flex items-center gap-2 rounded-full bg-[#EFF2F5] border border-slate-200/70 px-3.5 py-2 focus-within:border-[#1C8A9E]/50 focus-within:bg-white transition">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Buscar medicamentos, exámenes..."
                className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Fila de navegación con botón central + */}
            <div className="flex items-center justify-between px-1">
              {[
                { id: 'home', label: 'Inicio', icon: Home },
                { id: 'liquids', label: 'Líquidos', icon: Droplets },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToTab(item.id)}
                    className={`flex flex-col items-center justify-center py-0.5 px-2.5 rounded-2xl transition-all duration-200 active:scale-95 ${
                      isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.9} />
                    <span className={`text-[11px] mt-1 ${isActive ? 'font-bold text-slate-900' : 'font-medium'}`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}

              {/* Botón central + estilo píldora luminosa azul */}
              <button
                type="button"
                onClick={() => setShowQuickDockMenu((prev) => !prev)}
                aria-label="Acciones rápidas"
                className="w-16 h-11 rounded-full bg-[radial-gradient(circle_at_center,#BAE6FD_0%,#60C9FA_55%,#0EA5E9_100%)] text-white shadow-[0_6px_20px_-4px_rgba(14,165,233,0.65)] border border-white/80 flex items-center justify-center transition-all duration-200 active:scale-95 hover:brightness-105"
              >
                <Plus
                  className={`w-6 h-6 transition-transform duration-200 ${
                    showQuickDockMenu ? 'rotate-45' : 'rotate-0'
                  }`}
                  strokeWidth={2.2}
                />
              </button>

              {[
                { id: 'meds', label: 'Meds', icon: Pill },
                { id: 'more', label: 'Más', icon: LayoutGrid },
              ].map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id || (item.id === 'more' && (isSubScreen || activeTab === 'shifts'));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToTab(item.id)}
                    className={`relative flex flex-col items-center justify-center py-0.5 px-2.5 rounded-2xl transition-all duration-200 active:scale-95 ${
                      isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.9} />
                      {item.id === 'meds' && upcomingMedAlerts.length > 0 && (
                        <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                          {upcomingMedAlerts.length}
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] mt-1 ${isActive ? 'font-bold text-slate-900' : 'font-medium'}`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. VISTA INICIO (DASHBOARD FIEL A LA REFERENCIA VISUAL)
// ============================================================================
function HomeView({
  activeCaregiver,
  patient,
  todayFluidStats,
  currentShiftInfo,
  nextShiftInfo,
  medications,
  upcomingMedAlerts = [],
  onQuickTakeMed,
  exams,
  pendingExamsCount,
  globalSearch,
  setGlobalSearch,
  onNavigate,
  onSwitchUser,
}: any) {
  const latestMed = medications[0];
  const filteredResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;
    const matchedMeds = medications
      .filter((m) => m.name?.toLowerCase().includes(q) || m.dose?.toLowerCase().includes(q))
      .slice(0, 3);
    const matchedExams = exams
      .filter((e) => e.name?.toLowerCase().includes(q))
      .slice(0, 3);
    return { matchedMeds, matchedExams };
  }, [globalSearch, medications, exams]);

  return (
    <div className="space-y-6">
      {/* Saludo superior estilo "Hello! Martin Shah" */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5">
            <span>👋</span> ¡Hola, {activeCaregiver.name}!
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            {patient.fullName}
          </h1>
        </div>
        <button
          type="button"
          onClick={onSwitchUser}
          title="Cambiar de cuidador (PIN)"
          className="relative w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm active:scale-95 transition"
          style={{ backgroundColor: activeCaregiver.color || '#1C8A9E' }}
        >
          {activeCaregiver.name?.charAt(0).toUpperCase()}
          <span className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-[#1C8A9E] border-2 border-white" />
        </button>
      </div>

      {/* Buscador redondeado */}
      <div className="relative">
        <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Buscar medicamentos o exámenes..."
          className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-[#F4F6F9] text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1C8A9E]/30"
        />
        {globalSearch && (
          <button
            onClick={() => setGlobalSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Resultados rápidos de búsqueda */}
      {filteredResults && (
        <div className="bg-[#F8FAFC] border border-slate-100 rounded-3xl p-4 space-y-2.5">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Resultados rápidos
          </p>
          {filteredResults.matchedMeds.length === 0 && filteredResults.matchedExams.length === 0 ? (
            <p className="text-sm text-slate-500">Sin coincidencias para "{globalSearch}".</p>
          ) : (
            <>
              {filteredResults.matchedMeds.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onNavigate('meds')}
                  className="w-full text-left bg-white p-3 rounded-2xl border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-800">{m.name}</p>
                    <p className="text-xs text-slate-500">Dosis: {m.dose} • {formatTime12h(m.time)}</p>
                  </div>
                  <Pill className="w-4 h-4 text-amber-500" />
                </button>
              ))}
              {filteredResults.matchedExams.map((e) => (
                <button
                  key={e.id}
                  onClick={() => onNavigate('exams')}
                  className="w-full text-left bg-white p-3 rounded-2xl border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-800">{e.name}</p>
                    <p className="text-xs text-slate-500 capitalize">Estado: {e.status}</p>
                  </div>
                  <FileText className="w-4 h-4 text-[#1C8A9E]" />
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Notificaciones de Medicamentos Próximos */}
      {upcomingMedAlerts.length > 0 && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-800">
              <BellRing className="w-4 h-4 animate-pulse" />
              <span className="text-xs font-extrabold uppercase tracking-wide">
                Próximas tomas ({upcomingMedAlerts.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('meds')}
              className="text-[11px] font-bold text-[#1C8A9E]"
            >
              Ver agenda
            </button>
          </div>
          <div className="space-y-2">
            {upcomingMedAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.key}
                className="bg-white rounded-2xl p-3 border border-amber-100 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {alert.name} • <span className="text-[#1C8A9E]">{alert.dose}</span>
                  </p>
                  <p className="text-[11px] text-amber-700 font-semibold">
                    Hora: {formatTime12h(alert.timeStr)}{' '}
                    {alert.status === 'overdue'
                      ? `(atrasado ${Math.abs(alert.diffMins)} min)`
                      : alert.diffMins <= 0
                      ? '(¡Es ahora!)'
                      : `(en ${alert.diffMins} min)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickTakeMed(alert)}
                  className="px-3 py-1.5 rounded-xl bg-[#1C8A9E] text-white text-[11px] font-bold shrink-0 active:scale-95"
                >
                  Tomada
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accesos Rápidos ("Services" - 4 cuadrados pastel de la referencia) */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">Módulos Rápidos</h2>
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Líquidos', icon: Droplets, bg: '#E4ECF7', color: '#2563EB', tab: 'liquids' },
            { label: 'Meds', icon: Pill, bg: '#FDF2DC', color: '#D97706', tab: 'meds' },
            { label: 'Exámenes', icon: ClipboardList, bg: '#E0F2F7', color: '#1C8A9E', tab: 'exams' },
            { label: 'Historia', icon: Stethoscope, bg: '#F5E1E1', color: '#BE123C', tab: 'history' },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => onNavigate(tile.tab)}
                className="flex flex-col items-center gap-1.5 group active:scale-95 transition"
              >
                <div
                  className="w-full aspect-square rounded-2xl flex items-center justify-center shadow-2xs"
                  style={{ backgroundColor: tile.bg }}
                >
                  <Icon className="w-6 h-6" style={{ color: tile.color }} />
                </div>
                <span className="text-[11px] font-semibold text-slate-600">{tile.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tarjeta Principal Balance Hídrico (inspirada en tarjeta "Heart Rate" celeste pastel) */}
      <div
        onClick={() => onNavigate('liquids')}
        className="rounded-3xl bg-[#DCF2F7] p-5 cursor-pointer active:scale-[0.99] transition relative overflow-hidden"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-600">Balance Hídrico (Hoy)</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-4xl font-extrabold text-slate-900 tracking-tight">
                {todayFluidStats.balance > 0 ? `+${todayFluidStats.balance}` : todayFluidStats.balance}
              </span>
              <span className="text-sm font-semibold text-slate-600">ml</span>
            </div>
            <div className="flex items-center gap-3 mt-3 text-xs font-semibold">
              <span className="px-2.5 py-1 rounded-xl bg-white/75 text-[#1C8A9E]">
                Ingesta: {todayFluidStats.intake} ml
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-white/75 text-amber-700">
                Drenaje: {todayFluidStats.output} ml
              </span>
            </div>
          </div>
          {/* Onda decorativa estilo ECG de la referencia */}
          <svg
            viewBox="0 0 110 50"
            className="w-24 h-12 text-[#1C8A9E] shrink-0 mt-1"
            fill="none"
          >
            <path
              d="M2 28 H22 L30 14 L38 40 L48 6 L58 34 L66 24 H84 L92 18 L108 28"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Tarjetas gemelas pastel: Grupo Sanguíneo (#F5E1E1) y Peso (#E1F7E3) */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="rounded-3xl bg-[#F5E1E1] p-4 text-left active:scale-95 transition"
        >
          <div className="w-8 h-8 rounded-xl bg-white/60 flex items-center justify-center mb-3">
            <Droplets className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xs font-medium text-slate-600">Tipo de Sangre</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {patient.bloodType || '—'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="rounded-3xl bg-[#E1F7E3] p-4 text-left active:scale-95 transition"
        >
          <div className="w-8 h-8 rounded-xl bg-white/60 flex items-center justify-center mb-3">
            <Scale className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-xs font-medium text-slate-600">Peso Actual</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {patient.weight || '—'}
          </p>
        </button>
      </div>

      {/* Tarjeta de Turno Actual (inspirada en "Upcoming Appointments" turquesa) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">Turno de Cuidado Actual</h2>
          <button
            onClick={() => onNavigate('shifts')}
            className="text-xs font-bold text-[#1C8A9E]"
          >
            Ver agenda
          </button>
        </div>
        <div
          onClick={() => onNavigate('shifts')}
          className="rounded-3xl bg-[#4FB1C4] p-4 text-white flex items-center gap-4 shadow-sm cursor-pointer active:scale-[0.99] transition"
        >
          {(() => {
            const shiftDt = new Date(`${currentShiftInfo.shiftDate || getTodayStr()}T12:00:00`);
            return (
              <div className="w-16 h-16 rounded-2xl bg-[#2C8B9B] flex flex-col items-center justify-center shrink-0">
                <span className="text-xl font-extrabold leading-none">
                  {shiftDt.getDate()}
                </span>
                <span className="text-[11px] font-medium uppercase mt-1 opacity-90">
                  {shiftDt.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')}
                </span>
              </div>
            );
          })()}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs text-white/90 font-medium">
                {currentShiftInfo.slotMeta?.label} • {currentShiftInfo.slotMeta?.range}
              </p>
              {currentShiftInfo.startedYesterday && (
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold text-white">
                  Iniciado ayer
                </span>
              )}
            </div>
            <p className="text-lg font-bold truncate mt-0.5">
              {currentShiftInfo.assigned
                ? currentShiftInfo.assigned.caregiverName
                : 'Sin asignar todavía'}
            </p>
            <p className="text-xs text-white/80 mt-0.5">
              {currentShiftInfo.assigned
                ? 'A cargo del paciente ahora'
                : 'Toca aquí para tomar este turno'}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-white/80 shrink-0" />
        </div>

        {/* Próximo Turno */}
        {nextShiftInfo && (
          <div
            onClick={() => onNavigate('shifts')}
            className="cuida-card mt-3 p-3.5 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#FDF2DC] text-amber-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#1C8A9E]">
                  Próximo turno • {nextShiftInfo.dayLabel}
                </span>
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {nextShiftInfo.assigned
                    ? nextShiftInfo.assigned.caregiverName
                    : 'Sin asignar todavía'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {nextShiftInfo.slotMeta?.label} • {nextShiftInfo.slotMeta?.range}
                </p>
              </div>
            </div>
            <span className="cuida-btn-pill px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0">
              {nextShiftInfo.assigned ? 'Ver' : 'Tomar'}
            </span>
          </div>
        )}
      </div>

      {/* Últimos Reportes / Resumen rápido */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">Actividad Reciente</h2>
        <div className="space-y-3.5">
          <div
            onClick={() => onNavigate('meds')}
            className="cuida-card p-4 cursor-pointer active:scale-[0.99] transition space-y-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#E4ECF7] flex items-center justify-center shrink-0">
                <Pill className="w-5 h-5 text-[#1C8A9E]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {latestMed ? `Última toma: ${latestMed.name}` : 'Sin medicamentos hoy'}
                </p>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {latestMed
                    ? `${latestMed.dose} • ${formatTime12h(latestMed.time)} por ${latestMed.createdBy}`
                    : 'Toca para registrar una nueva toma'}
                </p>
              </div>
            </div>
            <div className="cuida-card-divider pt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-3 text-slate-400">
                <Pill className="w-4 h-4" />
                <Clock className="w-4 h-4" />
                <Bell className="w-4 h-4" />
              </div>
              <span className="cuida-pill-sky px-4 py-1.5 rounded-full text-white text-xs font-extrabold flex items-center gap-1">
                Ver <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div
            onClick={() => onNavigate('exams')}
            className="cuida-card p-4 cursor-pointer active:scale-[0.99] transition space-y-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#EFE4F7] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-purple-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">Exámenes Médicos</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {pendingExamsCount === 0
                    ? 'Todos los exámenes al día'
                    : `${pendingExamsCount} examen${pendingExamsCount > 1 ? 'es' : ''} pendiente${pendingExamsCount > 1 ? 's' : ''}`}
                </p>
              </div>
            </div>
            <div className="cuida-card-divider pt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-3 text-slate-400">
                <Paperclip className="w-4 h-4" />
                <FileText className="w-4 h-4" />
                <Eye className="w-4 h-4" />
              </div>
              <span className="cuida-pill-sky px-4 py-1.5 rounded-full text-white text-xs font-extrabold flex items-center gap-1">
                Abrir <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PdfReportModal({ open, onClose, title, records, onGenerate }: any) {
  const [mode, setMode] = useState<ReportPeriodMode>('daily');
  const [startDate, setStartDate] = useState(getTodayStr());
  const [endDate, setEndDate] = useState(getTodayStr());

  if (!open) return null;

  const { start, end, label } = getPeriodRange(mode, startDate, endDate);
  const matched = filterByDateRange(records, start, end);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">Descargar Reporte PDF</h3>
            <p className="text-xs text-slate-500">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'daily', label: 'Diario (Hoy)' },
            { id: 'weekly', label: 'Semanal (7d)' },
            { id: 'custom', label: 'Elegir días' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id as ReportPeriodMode)}
              className={`py-2.5 px-2 rounded-2xl text-xs font-bold border transition ${
                mode === opt.id
                  ? 'bg-[#1C8A9E] border-[#1C8A9E] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {mode === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Desde</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Hasta</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
          </div>
        )}

        <div className="p-3 rounded-2xl bg-[#E0F2F7]/60 text-xs text-slate-700 flex items-center justify-between">
          <span>Período: <strong>{label}</strong></span>
          <span className="font-extrabold text-[#1C8A9E]">{matched.length} reg.</span>
        </div>

        <button
          type="button"
          onClick={() => {
            onGenerate(matched, label, start, end);
            onClose();
          }}
          className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
        >
          <Download className="w-4 h-4" />
          Descargar PDF
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 7. MÓDULO A: CONTROL DE LÍQUIDOS (BALANCE HÍDRICO)
// ============================================================================
function LiquidsView({ liquids, todayFluidStats, patientName, onAdd, onUpdate, onDelete }: any) {
  const [modalType, setModalType] = useState<string | null>(null); // 'ingesta' | 'drenaje' | null
  const [editingId, setEditingId] = useState<string | null>(null);
  const [liquidType, setLiquidType] = useState('Agua');
  const [amountMl, setAmountMl] = useState('200');
  const [date, setDate] = useState(getTodayStr());
  const [time, setTime] = useState(getCurrentTimeStr());
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState('all'); // all | ingesta | drenaje
  const [balancePeriod, setBalancePeriod] = useState<'day' | 'week' | 'month'>('day');
  const [showPdfModal, setShowPdfModal] = useState(false);

  const openModal = (type) => {
    setEditingId(null);
    setModalType(type);
    setDate(getTodayStr());
    setTime(getCurrentTimeStr());
    setNotes('');
    if (type === 'ingesta') {
      setLiquidType('Agua');
      setAmountMl('200');
    } else {
      setLiquidType('Orina');
      setAmountMl('250');
    }
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setModalType(item.category || 'ingesta');
    setLiquidType(item.liquidType || (item.category === 'ingesta' ? 'Agua' : 'Orina'));
    setAmountMl(String(item.amountMl || 200));
    setDate(item.date || getTodayStr());
    setTime(item.time || getCurrentTimeStr());
    setNotes(item.notes || '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericMl = Number(amountMl);
    if (!numericMl || numericMl <= 0) return;

    const payload = {
      category: modalType,
      liquidType: modalType === 'ingesta' ? liquidType : liquidType || 'Orina',
      amountMl: numericMl,
      date,
      time,
      notes: notes.trim(),
      timestampKey: `${date}T${time}`,
    };

    const ok = editingId ? await onUpdate(editingId, payload) : await onAdd(payload);
    if (ok) {
      setModalType(null);
      setEditingId(null);
    }
  };

  const periodInfo = useMemo(() => {
    const today = getTodayStr();
    if (balancePeriod === 'day') {
      return {
        start: today,
        end: today,
        shortLabel: 'hoy',
        rangeLabel: `Hoy (${today})`,
      };
    }
    if (balancePeriod === 'week') {
      const { start, end } = getPeriodRange('weekly');
      return {
        start,
        end,
        shortLabel: 'semana',
        rangeLabel: `Últimos 7 días (${start} al ${end})`,
      };
    }
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    return {
      start: monthStart,
      end: today,
      shortLabel: 'mes',
      rangeLabel: `Este mes (${monthStart} al ${today})`,
    };
  }, [balancePeriod]);

  const periodLiquids = useMemo(
    () => filterByDateRange(liquids, periodInfo.start, periodInfo.end),
    [liquids, periodInfo.start, periodInfo.end]
  );

  const periodFluidStats = useMemo(() => {
    if (balancePeriod === 'day' && todayFluidStats) return todayFluidStats;
    let intake = 0;
    let output = 0;
    periodLiquids.forEach((l: any) => {
      const amt = Number(l.amountMl) || 0;
      if (l.category === 'ingesta') intake += amt;
      else output += amt;
    });
    return { intake, output, balance: intake - output };
  }, [balancePeriod, todayFluidStats, periodLiquids]);

  const filtered = periodLiquids.filter((l: any) => (filter === 'all' ? true : l.category === filter));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Balance Hídrico</h1>
          <p className="text-xs text-slate-500 mt-0.5">Control de ingesta y drenaje en ml</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPdfModal(true)}
          className="cuida-btn-pill px-3.5 py-2 rounded-full font-bold text-xs flex items-center gap-1.5 hover:bg-slate-50 active:scale-95 transition shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          PDF
        </button>
      </div>

      {/* Selector de período: Día / Semana / Mes */}
      <div className="space-y-2">
        <div className="cuida-seg-track grid grid-cols-3 gap-1">
          {[
            { id: 'day', label: 'Día' },
            { id: 'week', label: 'Semana' },
            { id: 'month', label: 'Mes' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setBalancePeriod(p.id as 'day' | 'week' | 'month')}
              className={`py-2 rounded-full text-xs font-extrabold transition-all duration-200 ${
                balancePeriod === p.id
                  ? 'cuida-seg-active'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] font-semibold text-slate-400 text-center">
          {periodInfo.rangeLabel}
        </p>
      </div>

      {/* Resumen superior según período */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-3xl bg-[#E0F2F7] p-3.5 text-center transition-all">
          <p className="text-[11px] font-semibold text-slate-600">Ingerido ({periodInfo.shortLabel})</p>
          <p className="text-xl font-extrabold text-[#1C8A9E] mt-1">{periodFluidStats.intake}</p>
          <p className="text-[10px] font-bold text-slate-500">ml</p>
        </div>
        <div className="rounded-3xl bg-[#FDF2DC] p-3.5 text-center transition-all">
          <p className="text-[11px] font-semibold text-slate-600">Drenado ({periodInfo.shortLabel})</p>
          <p className="text-xl font-extrabold text-amber-700 mt-1">{periodFluidStats.output}</p>
          <p className="text-[10px] font-bold text-slate-500">ml</p>
        </div>
        <div className="rounded-3xl bg-[#E1F7E3] p-3.5 text-center transition-all">
          <p className="text-[11px] font-semibold text-slate-600">Balance</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">
            {periodFluidStats.balance > 0 ? `+${periodFluidStats.balance}` : periodFluidStats.balance}
          </p>
          <p className="text-[10px] font-bold text-slate-500">ml</p>
        </div>
      </div>

      {/* Botones rápidos con una mano */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openModal('ingesta')}
          className="cuida-btn-gradient py-3 px-4 rounded-full font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition"
        >
          <ArrowDownCircle className="w-5 h-5" />
          + Ingesta
        </button>
        <button
          type="button"
          onClick={() => openModal('drenaje')}
          className="cuida-btn-pill py-3 px-4 rounded-full font-bold text-sm text-amber-700 flex items-center justify-center gap-2 active:scale-95 transition"
        >
          <ArrowUpCircle className="w-5 h-5 text-amber-600" />
          + Drenaje / Orina
        </button>
      </div>

      {/* Filtros */}
      <div className="cuida-seg-track inline-flex gap-1">
        {[
          { id: 'all', label: 'Todos' },
          { id: 'ingesta', label: 'Ingesta' },
          { id: 'drenaje', label: 'Drenaje' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              filter === f.id
                ? 'cuida-seg-active'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista de registros */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#F8FAFC] border border-dashed border-slate-200 p-8 text-center">
          <Droplets className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">Sin registros todavía</p>
          <p className="text-xs text-slate-400 mt-1">
            Usa los botones superiores para registrar agua, comidas líquidas u orina.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isIntake = item.category === 'ingesta';
            return (
              <div
                key={item.id}
                className="cuida-card p-4 space-y-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isIntake ? 'bg-[#E0F2F7] text-[#1C8A9E]' : 'bg-[#FDF2DC] text-amber-700'
                    }`}
                  >
                    {isIntake ? (
                      <ArrowDownCircle className="w-5 h-5" />
                    ) : (
                      <ArrowUpCircle className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">
                        {item.liquidType}
                      </span>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          isIntake
                            ? 'bg-[#E0F2F7] text-[#1C8A9E]'
                            : 'bg-[#FDF2DC] text-amber-800'
                        }`}
                      >
                        {isIntake ? '+' : '-'}
                        {item.amountMl} ml
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateFriendly(item.date)} • {formatTime12h(item.time)}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-slate-600 bg-white/80 border border-slate-200/60 rounded-xl px-2.5 py-1.5 mt-1.5">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="cuida-card-divider pt-2 flex items-center justify-between gap-2">
                  <AuditBadge createdBy={item.createdBy} createdAt={item.createdAt} />
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-2 rounded-xl text-slate-400 hover:text-[#1C8A9E] hover:bg-white/80 transition"
                      title="Editar registro"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal rápido de registro */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingId
                  ? modalType === 'ingesta'
                    ? 'Editar Ingesta'
                    : 'Editar Drenaje / Orina'
                  : modalType === 'ingesta'
                  ? 'Registrar Ingesta'
                  : 'Registrar Drenaje / Orina'}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalType === 'ingesta' ? (
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-2">
                  Tipo de líquido
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {LIQUID_TYPES.map((lt) => (
                    <button
                      key={lt.label}
                      type="button"
                      onClick={() => {
                        setLiquidType(lt.label);
                        setAmountMl(String(lt.defaultMl));
                      }}
                      className={`p-2.5 rounded-2xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                        liquidType === lt.label
                          ? 'bg-[#E0F2F7] border-[#1C8A9E] text-[#1C8A9E]'
                          : 'bg-slate-50 border-slate-100 text-slate-600'
                      }`}
                    >
                      <span>{lt.icon}</span>
                      <span className="truncate">{lt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-2">
                  Tipo de evacuación
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Orina', 'Sonda / Drenaje', 'Otro'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setLiquidType(opt)}
                      className={`p-2.5 rounded-2xl text-xs font-bold border transition ${
                        liquidType === opt
                          ? 'bg-[#FDF2DC] border-amber-500 text-amber-800'
                          : 'bg-slate-50 border-slate-100 text-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                Cantidad (ml)
              </label>
              <div className="flex gap-2 mb-2">
                {[100, 150, 200, 250, 300].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountMl(String(preset))}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                      String(preset) === amountMl
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="number"
                required
                min="1"
                value={amountMl}
                onChange={(e) => setAmountMl(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-base font-bold text-slate-900 focus:outline-none focus:border-[#1C8A9E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Fecha</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Hora</label>
                <div className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 focus-within:border-[#1C8A9E] focus-within:bg-white transition">
                  <Time12hInput value={time} onChange={setTime} />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                {modalType === 'ingesta' ? 'Observaciones' : 'Color, aspecto u observaciones'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  modalType === 'ingesta'
                    ? 'Ej. Lo tomó despacio, buena tolerancia'
                    : 'Ej. Color amarillo claro, normal'
                }
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-md active:scale-95 transition ${
                modalType === 'ingesta' ? 'bg-[#1C8A9E]' : 'bg-[#E68A3E]'
              }`}
            >
              {editingId ? 'Guardar Cambios' : 'Guardar Registro'}
            </button>
          </form>
        </div>
      )}

      <PdfReportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="Balance Hídrico (Líquidos)"
        records={liquids}
        onGenerate={(matched, label, start, end) => {
          const intake = matched
            .filter((l) => l.category === 'ingesta')
            .reduce((acc, l) => acc + (Number(l.amountMl) || 0), 0);
          const output = matched
            .filter((l) => l.category === 'drenaje')
            .reduce((acc, l) => acc + (Number(l.amountMl) || 0), 0);
          const balance = intake - output;
          downloadSectionPdf({
            title: 'Reporte de Balance Hídrico (Líquidos)',
            patientName,
            periodLabel: label,
            summaryLines: [
              `Total Ingesta: ${intake} ml   |   Total Drenaje: ${output} ml   |   Balance: ${
                balance > 0 ? `+${balance}` : balance
              } ml`,
            ],
            columns: ['Fecha', 'Hora', 'Tipo', 'Detalle', 'Cantidad (ml)', 'Notas', 'Registrado por'],
            rows: matched.map((l) => [
              l.date || '',
              formatTime12h(l.time || ''),
              l.category === 'ingesta' ? 'Ingesta' : 'Drenaje',
              l.liquidType || '',
              `${l.category === 'ingesta' ? '+' : '-'}${l.amountMl || 0}`,
              l.notes || '—',
              l.createdBy || 'Familiar',
            ]),
            filename: `reporte-liquidos-${start}-a-${end}.pdf`,
          });
        }}
      />
    </div>
  );
}

// ============================================================================
// 8. MÓDULO B: CONTROL DE MEDICAMENTOS (LÍNEA DE TIEMPO)
// ============================================================================
function MedicationsView({
  medications,
  medSchedules = [],
  todayMedAgenda = [],
  upcomingMedAlerts = [],
  patientName,
  onAdd,
  onUpdate,
  onDelete,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}: any) {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showScheduledListModal, setShowScheduledListModal] = useState(false);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [time, setTime] = useState(getCurrentTimeStr());
  const [notes, setNotes] = useState('');

  // Modal para programar medicamento (dosis al día + horas)
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [schName, setSchName] = useState('');
  const [schDose, setSchDose] = useState('');
  const [schDosesPerDay, setSchDosesPerDay] = useState(2);
  const [schTimes, setSchTimes] = useState<string[]>(['08:00', '20:00']);
  const [schNotes, setSchNotes] = useState('');
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const getDefaultTimes = (count: number): string[] => {
    const presets: Record<number, string[]> = {
      1: ['08:00'],
      2: ['08:00', '20:00'],
      3: ['08:00', '14:00', '20:00'],
      4: ['06:00', '12:00', '18:00', '23:00'],
      5: ['06:00', '10:00', '14:00', '18:00', '22:00'],
      6: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    };
    return presets[count] || Array.from({ length: count }, (_, i) => `${String((8 + i * 3) % 24).padStart(2, '0')}:00`);
  };

  const handleDosesCountChange = (count: number) => {
    setSchDosesPerDay(count);
    setSchTimes((prev) => {
      const defaults = getDefaultTimes(count);
      return defaults.map((def, idx) => prev[idx] || def);
    });
  };

  const openScheduleModal = () => {
    setEditingScheduleId(null);
    setSchName('');
    setSchDose('');
    setSchDosesPerDay(2);
    setSchTimes(['08:00', '20:00']);
    setSchNotes('');
    setShowScheduleModal(true);
  };

  const openEditScheduleModal = (sch: any) => {
    const times = Array.isArray(sch.times) && sch.times.length > 0 ? sch.times : ['08:00'];
    setEditingScheduleId(sch.id);
    setSchName(sch.name || '');
    setSchDose(sch.dose || '');
    setSchDosesPerDay(times.length);
    setSchTimes(times);
    setSchNotes(sch.notes || '');
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async (e: any) => {
    e.preventDefault();
    if (!schName.trim() || !schDose.trim()) return;
    const cleanTimes = [...schTimes].filter(Boolean).sort();
    const payload = {
      name: schName.trim(),
      dose: schDose.trim(),
      dosesPerDay: cleanTimes.length,
      times: cleanTimes,
      notes: schNotes.trim(),
    };
    const ok = editingScheduleId
      ? await onUpdateSchedule(editingScheduleId, payload)
      : await onAddSchedule(payload);
    if (ok) {
      setShowScheduleModal(false);
      setEditingScheduleId(null);
    }
  };

  const requestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
    } catch {
      // ignore
    }
  };

  const markAgendaTaken = (item: any) =>
    onAdd({
      name: item.name,
      dose: item.dose,
      date: getTodayStr(),
      time: getCurrentTimeStr(),
      notes: item.notes || `Toma programada (${item.timeStr})`,
      scheduleId: item.scheduleId,
      scheduledTime: item.timeStr,
      timestampKey: `${getTodayStr()}T${getCurrentTimeStr()}`,
    });

  // Sugerencias rápidas basadas en medicamentos programados y ya registrados
  const recentMedNames = useMemo(() => {
    const map = new Map();
    medSchedules.forEach((s: any) => {
      if (s.name && !map.has(s.name.toLowerCase())) {
        map.set(s.name.toLowerCase(), { name: s.name, dose: s.dose || '', scheduled: true });
      }
    });
    medications.forEach((m: any) => {
      if (m.name && !map.has(m.name.toLowerCase())) {
        map.set(m.name.toLowerCase(), { name: m.name, dose: m.dose || '', scheduled: false });
      }
    });
    return Array.from(map.values()).slice(0, 10);
  }, [medications, medSchedules]);

  // Agrupar cronológicamente por día
  const groupedByDay = useMemo(() => {
    const groups = {};
    medications.forEach((m) => {
      const key = m.date || getTodayStr();
      if (!groups[key]) groups[key] = [];
      groups[key].push(m);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [medications]);

  const openQuickModal = () => {
    setEditingId(null);
    setName('');
    setDose('');
    setDate(getTodayStr());
    setTime(getCurrentTimeStr());
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (med) => {
    setEditingId(med.id);
    setName(med.name || '');
    setDose(med.dose || '');
    setDate(med.date || getTodayStr());
    setTime(med.time || getCurrentTimeStr());
    setNotes(med.notes || '');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !dose.trim()) return;
    const payload = {
      name: name.trim(),
      dose: dose.trim(),
      date,
      time,
      notes: notes.trim(),
      timestampKey: `${date}T${time}`,
    };
    const ok = editingId ? await onUpdate(editingId, payload) : await onAdd(payload);
    if (ok) {
      setShowModal(false);
      setEditingId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header adaptado a móvil */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Medicamentos</h1>
            <p className="text-xs text-slate-500 mt-0.5">Horarios diarios y línea de tiempo</p>
          </div>
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="cuida-btn-pill px-3.5 py-2 rounded-full font-bold text-xs flex items-center gap-1.5 hover:bg-slate-50 active:scale-95 transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={openScheduleModal}
            className="cuida-btn-pill w-full py-2.5 px-3 rounded-full font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Bell className="w-4 h-4 shrink-0 text-[#1C8A9E]" />
            <span>Planificar horario</span>
          </button>
          <button
            type="button"
            onClick={openQuickModal}
            className="cuida-btn-gradient w-full py-2.5 px-3 rounded-full font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Registrar toma</span>
          </button>
        </div>
      </div>

      {/* Notificaciones de próximas tomas + permiso de navegador */}
      {(upcomingMedAlerts.length > 0 || notifPerm === 'default') && (
        <div className="space-y-2.5">
          {notifPerm === 'default' && (
            <div className="p-3.5 rounded-2xl bg-[#E0F2F7]/70 border border-[#1C8A9E]/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-[#1C8A9E] shrink-0" />
                <p className="text-xs text-slate-700">
                  Activa las notificaciones para recibir avisos cuando se acerque una dosis.
                </p>
              </div>
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className="px-3 py-1.5 rounded-xl bg-[#1C8A9E] text-white text-[11px] font-bold shrink-0"
              >
                Activar
              </button>
            </div>
          )}

          {upcomingMedAlerts.length > 0 && (
            <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-amber-800">
                <BellRing className="w-4 h-4 animate-pulse" />
                <p className="text-xs font-extrabold uppercase">
                  Toma próxima / pendiente ahora ({upcomingMedAlerts.length})
                </p>
              </div>
              {upcomingMedAlerts.map((alert: any) => (
                <div
                  key={alert.key}
                  className="bg-white rounded-2xl p-3 border border-amber-100 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900">
                      {alert.name} • <span className="text-[#1C8A9E]">{alert.dose}</span>
                    </p>
                    <p className="text-[11px] text-amber-700 font-semibold">
                      Hora: {formatTime12h(alert.timeStr)}{' '}
                      {alert.status === 'overdue'
                        ? `(atrasada ${Math.abs(alert.diffMins)} min)`
                        : alert.diffMins <= 0
                        ? '(¡Es ahora!)'
                        : `(en ${alert.diffMins} min)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markAgendaTaken(alert)}
                    className="px-3 py-1.5 rounded-xl bg-[#1C8A9E] text-white text-[11px] font-bold shrink-0"
                  >
                    Marcar tomada
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Agenda de Hoy (Pauta Diaria) */}
      {todayMedAgenda.length > 0 && (
        <div className="p-4 rounded-3xl bg-[#F8FAFC] border border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
              Agenda de Hoy ({todayMedAgenda.filter((a: any) => a.status === 'taken').length}/
              {todayMedAgenda.length} tomadas)
            </h2>
            <span className="text-[11px] text-slate-400 font-semibold">
              {medSchedules.length} med(s) programados
            </span>
          </div>

          <div className="space-y-2">
            {todayMedAgenda.map((item: any) => {
              const isTaken = item.status === 'taken';
              const isAlert = item.status === 'upcoming' || item.status === 'overdue';
              return (
                <div
                  key={item.key}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                    isTaken
                      ? 'bg-[#E1F7E3]/50 border-emerald-200'
                      : isAlert
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-white border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-extrabold shrink-0 ${
                        isTaken
                          ? 'bg-emerald-600 text-white'
                          : isAlert
                          ? 'bg-amber-500 text-white'
                          : 'bg-[#E0F2F7] text-[#1C8A9E]'
                      }`}
                    >
                      {formatTime12h(item.timeStr)}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-extrabold truncate ${
                          isTaken ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                      >
                        {item.name} • {item.dose}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isTaken
                          ? `Tomada a las ${formatTime12h(item.takenRecord?.time || item.timeStr)}`
                          : item.status === 'overdue'
                          ? `Atrasada (${Math.abs(item.diffMins)} min)`
                          : item.status === 'upcoming'
                          ? item.diffMins <= 0
                            ? '¡Toca ahora!'
                            : `En ${item.diffMins} min`
                          : 'Programada'}
                      </p>
                    </div>
                  </div>
                  {isTaken ? (
                    <span className="text-emerald-600 shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markAgendaTaken(item)}
                      className="cuida-pill-sky px-3.5 py-1.5 rounded-full text-white text-[11px] font-extrabold shrink-0 active:scale-95 transition"
                    >
                      Tomar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Botón para abrir modal de Medicamentos Programados */}
      <button
        type="button"
        onClick={() => setShowScheduledListModal(true)}
        className="cuida-btn-pill w-full py-3 px-4 rounded-full flex items-center justify-between gap-2 active:scale-[0.99] transition"
      >
        <span className="flex items-center gap-2.5 text-xs font-extrabold text-slate-800">
          <span className="w-7 h-7 rounded-full bg-[#E0F2F7] text-[#1C8A9E] flex items-center justify-center shrink-0">
            <Pill className="w-3.5 h-3.5" />
          </span>
          Medicamentos programados
        </span>
        <span className="flex items-center gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2F7] text-[#1C8A9E] text-[11px] font-extrabold">
            {medSchedules.length}
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </span>
      </button>

      {/* Modal con la lista de Medicamentos Programados */}
      {showScheduledListModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto modal-sheet-enter">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Medicamentos Programados</h3>
                <p className="text-xs text-slate-500">
                  {medSchedules.length} pauta(s) activa(s) en la agenda diaria
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowScheduledListModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {medSchedules.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center space-y-2">
                <Pill className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-600">Sin medicamentos programados</p>
                <p className="text-xs text-slate-400">
                  Programa un horario para recibir alertas y verlo en la Agenda de Hoy.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {medSchedules.map((sch: any) => (
                  <div
                    key={sch.id}
                    className="cuida-card p-4 space-y-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 break-words">
                        {sch.name} <span className="text-[#1C8A9E]">• {sch.dose}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[11px] font-semibold text-slate-500 mr-1">
                          {sch.dosesPerDay || sch.times?.length || 1}x/día:
                        </span>
                        {(sch.times || []).map((t: string, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-full bg-[#E0F2F7] text-[#1C8A9E] text-[10px] font-extrabold"
                          >
                            {formatTime12h(t)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="cuida-card-divider pt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 font-medium truncate">
                        {sch.notes || 'Pauta diaria activa'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setShowScheduledListModal(false);
                            openEditScheduleModal(sch);
                          }}
                          className="p-2 rounded-xl text-slate-400 hover:text-[#1C8A9E] hover:bg-white/80 transition"
                          title="Editar horario"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSchedule(sch.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
                          title="Eliminar medicamento programado"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowScheduledListModal(false);
                openScheduleModal();
              }}
              className="cuida-btn-gradient w-full py-3 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              Programar nuevo medicamento
            </button>
          </div>
        </div>
      )}

      {groupedByDay.length === 0 ? (
        <div className="rounded-3xl bg-[#F8FAFC] border border-dashed border-slate-200 p-8 text-center">
          <Pill className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">Sin medicamentos registrados</p>
          <p className="text-xs text-slate-400 mt-1">
            Registra la primera toma en menos de 10 segundos con el botón superior.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([day, items]: [string, any[]]) => (
            <div key={day}>
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-xl bg-[#FDF2DC] text-amber-800 text-xs font-bold capitalize">
                  {formatDateFriendly(day)}
                </span>
                <div className="h-px bg-slate-100 flex-1" />
              </div>

              <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                {items.map((med) => (
                  <div
                    key={med.id}
                    className="cuida-card relative p-4 space-y-2.5"
                  >
                    <span className="absolute -left-[21px] top-5 w-3.5 h-3.5 rounded-full bg-[#1C8A9E] border-2 border-white shadow-xs" />
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-slate-900">{med.name}</h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2F7] text-[#1C8A9E] text-xs font-bold">
                          {med.dose}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Suministrado a las <strong>{formatTime12h(med.time)}</strong>
                      </p>
                      {med.notes && (
                        <p className="text-xs text-slate-600 bg-white/80 border border-slate-200/60 rounded-xl px-2.5 py-1.5 mt-2">
                          {med.notes}
                        </p>
                      )}
                    </div>
                    <div className="cuida-card-divider pt-2 flex items-center justify-between gap-2">
                      <AuditBadge createdBy={med.createdBy} createdAt={med.createdAt} />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(med)}
                          className="p-2 rounded-xl text-slate-400 hover:text-[#1C8A9E] hover:bg-white/80 transition"
                          title="Editar toma"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(med.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
                          title="Eliminar toma"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de registro rápido (< 10 segundos) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Editar Toma de Medicamento' : 'Registrar Toma Rápida'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {recentMedNames.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                    Frecuentes (desliza y toca)
                  </p>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {recentMedNames.length} disponibles
                  </span>
                </div>
                <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory -mx-1 px-1">
                  {recentMedNames.map((rm) => {
                    const isSelected =
                      name.trim().toLowerCase() === rm.name.toLowerCase() &&
                      dose.trim().toLowerCase() === rm.dose.toLowerCase();
                    return (
                      <button
                        key={rm.name}
                        type="button"
                        onClick={() => {
                          setName(rm.name);
                          setDose(rm.dose);
                        }}
                        className={`snap-start shrink-0 w-36 p-2.5 rounded-2xl border text-left transition active:scale-95 ${
                          isSelected
                            ? 'bg-[#E0F2F7] border-[#1C8A9E] shadow-xs'
                            : 'bg-[#FDF2DC]/60 border-amber-200/70 hover:bg-[#FDF2DC]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#1C8A9E] text-white'
                                : 'bg-amber-200/70 text-amber-900'
                            }`}
                          >
                            <Pill className="w-3 h-3" />
                          </span>
                          <span className="text-[10px] font-extrabold uppercase text-slate-500 truncate">
                            {rm.scheduled ? 'Programado' : 'Frecuente'}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-slate-900 truncate">{rm.name}</p>
                        <p className="text-[11px] font-semibold text-[#1C8A9E] truncate mt-0.5">
                          {rm.dose || 'Sin dosis'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Nombre del medicamento *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Losartán, Metformina, Acetaminofén"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#1C8A9E]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Dosis exacta *
              </label>
              <input
                type="text"
                required
                value={dose}
                onChange={(e) => setDose(e.target.value)}
                placeholder="Ej. 50 mg (1 tableta) / 5 ml"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#1C8A9E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 focus-within:border-[#1C8A9E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1C8A9E]/15 transition">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-lg bg-[#E0F2F7] text-[#1C8A9E] flex items-center justify-center">
                      <Calendar className="w-3 h-3" />
                    </span>
                    Fecha
                  </span>
                  <button
                    type="button"
                    onClick={() => setDate(getTodayStr())}
                    className="text-[10px] font-bold text-[#1C8A9E] hover:underline"
                  >
                    Hoy
                  </button>
                </div>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-sm font-extrabold text-slate-900 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 focus-within:border-[#1C8A9E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1C8A9E]/15 transition">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-lg bg-[#FDF2DC] text-amber-800 flex items-center justify-center">
                      <Clock className="w-3 h-3" />
                    </span>
                    Hora
                  </span>
                  <button
                    type="button"
                    onClick={() => setTime(getCurrentTimeStr())}
                    className="text-[10px] font-bold text-[#1C8A9E] hover:underline"
                  >
                    Ahora
                  </button>
                </div>
                <Time12hInput value={time} onChange={setTime} />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Observaciones</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Tomado después del desayuno"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm shadow-md active:scale-95 transition"
            >
              {editingId ? 'Guardar Cambios' : 'Confirmar Suministro'}
            </button>
          </form>
        </div>
      )}

      {/* Modal para programar medicamento con dosis al día y horas */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSaveSchedule}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingScheduleId ? 'Editar Horario de Medicamento' : 'Programar Medicamento'}
              </h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Medicamento *
              </label>
              <input
                type="text"
                required
                value={schName}
                onChange={(e) => setSchName(e.target.value)}
                placeholder="Ej. Losartán"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Dosis por toma *
              </label>
              <input
                type="text"
                required
                value={schDose}
                onChange={(e) => setSchDose(e.target.value)}
                placeholder="Ej. 50 mg (1 tableta)"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                ¿Cuántas dosis al día?
              </label>
              <div className="grid grid-cols-6 gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => handleDosesCountChange(cnt)}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                      schDosesPerDay === cnt
                        ? 'bg-[#1C8A9E] border-[#1C8A9E] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {cnt}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                Horas de cada toma
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {schTimes.map((t, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2.5 focus-within:border-[#1C8A9E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1C8A9E]/15 transition"
                  >
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase flex items-center gap-1 mb-1">
                      <Clock className="w-3 h-3 text-[#1C8A9E]" />
                      Toma {idx + 1}
                    </span>
                    <Time12hInput
                      compact
                      value={t}
                      onChange={(val) => {
                        setSchTimes((prev) => prev.map((old, i) => (i === idx ? val : old)));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Indicaciones (opcional)
              </label>
              <input
                type="text"
                value={schNotes}
                onChange={(e) => setSchNotes(e.target.value)}
                placeholder="Ej. Tomar con comida"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm shadow-md active:scale-95 transition"
            >
              {editingScheduleId ? 'Guardar Horario' : 'Guardar en Agenda'}
            </button>
          </form>
        </div>
      )}

      <PdfReportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="Medicamentos Suministrados"
        records={medications}
        onGenerate={(matched, label, start, end) => {
          downloadSectionPdf({
            title: 'Reporte de Medicamentos Suministrados',
            patientName,
            periodLabel: label,
            summaryLines: [`Total de tomas registradas: ${matched.length}`],
            columns: ['Fecha', 'Hora', 'Medicamento', 'Dosis', 'Observaciones', 'Registrado por'],
            rows: matched.map((m) => [
              m.date || '',
              formatTime12h(m.time || ''),
              m.name || '',
              m.dose || '',
              m.notes || '—',
              m.createdBy || 'Familiar',
            ]),
            filename: `reporte-medicamentos-${start}-a-${end}.pdf`,
          });
        }}
      />
    </div>
  );
}

// ============================================================================
// 9. MÓDULO E: TURNOS DE CUIDADO FAMILIAR
// ============================================================================
function ShiftsView({
  shifts,
  caregivers = [],
  activeCaregiver,
  patientName,
  onAssign,
  onRelease,
  onUpdate,
  onAddCustom,
}: any) {
  const [viewMode, setViewMode] = useState('day'); // day | week
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [customLabel, setCustomLabel] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [editCaregiverName, setEditCaregiverName] = useState('');
  const [showPdfModal, setShowPdfModal] = useState(false);

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);

  const customShiftsForDay = shifts.filter(
    (s) => s.date === selectedDate && !SHIFT_SLOTS.some((sl) => sl.id === s.slotId)
  );

  const addHoursToTime = (timeStr: string, hoursToAdd: number) => {
    const [h, m] = (timeStr || '10:00').split(':').map(Number);
    const totalMins = (((h || 0) * 60 + (m || 0) + hoursToAdd * 60) % 1440 + 1440) % 1440;
    const nh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const nm = String(totalMins % 60).padStart(2, '0');
    return `${nh}:${nm}`;
  };

  const openEditShift = (shift) => {
    setEditingShift(shift);
    setCustomLabel(shift.slotLabel || '');
    const parts = (shift.range || '10:00 - 12:00').split('-').map((p: string) => p.trim());
    setStartTime(/^\d{2}:\d{2}$/.test(parts[0] || '') ? parts[0] : '10:00');
    setEndTime(/^\d{2}:\d{2}$/.test(parts[1] || '') ? parts[1] : '12:00');
    setEditCaregiverName(shift.caregiverName || activeCaregiver.name);
    setShowCustomModal(true);
  };

  const handleCreateOrUpdateShift = async (e) => {
    e.preventDefault();
    if (!customLabel.trim()) return;
    const formattedRange = `${startTime} - ${endTime}`;
    if (editingShift) {
      const selectedCg = caregivers.find((c) => c.name === editCaregiverName);
      const ok = await onUpdate(editingShift.id, {
        slotLabel: customLabel.trim(),
        range: formattedRange,
        caregiverName: editCaregiverName || editingShift.caregiverName,
        caregiverColor: selectedCg?.color || editingShift.caregiverColor || '#1C8A9E',
      });
      if (ok) {
        setEditingShift(null);
        setCustomLabel('');
        setShowCustomModal(false);
      }
      return;
    }

    const ok = await onAddCustom({
      date: selectedDate,
      slotId: `custom-${Date.now()}`,
      slotLabel: customLabel.trim(),
      range: formattedRange,
      caregiverName: activeCaregiver.name,
      caregiverColor: activeCaregiver.color || '#1C8A9E',
    });
    if (ok) {
      setCustomLabel('');
      setShowCustomModal(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Turnos Familiares</h1>
          <p className="text-xs text-slate-500 mt-0.5">Coordina quién acompaña al paciente</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="px-2.5 py-2 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1 hover:bg-slate-200 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <div className="flex bg-slate-100 p-1 rounded-2xl">
            <button
              onClick={() => setViewMode('day')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                viewMode === 'day' ? 'bg-white text-[#1C8A9E] shadow-2xs' : 'text-slate-500'
              }`}
            >
              Diario
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                viewMode === 'week' ? 'bg-white text-[#1C8A9E] shadow-2xs' : 'text-slate-500'
              }`}
            >
              Semanal
            </button>
          </div>
        </div>
      </div>

      {/* Selector de días de la semana */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekDays.map((wd) => {
          const isSelected = wd.dateStr === selectedDate;
          return (
            <button
              key={wd.dateStr}
              onClick={() => setSelectedDate(wd.dateStr)}
              className={`py-2.5 rounded-2xl flex flex-col items-center transition active:scale-95 ${
                isSelected
                  ? 'bg-[#1C8A9E] text-white shadow-sm'
                  : wd.isToday
                  ? 'bg-[#E0F2F7] text-[#1C8A9E]'
                  : 'bg-slate-50 text-slate-600'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase">{wd.dayShort}</span>
              <span className="text-sm font-extrabold mt-0.5">{wd.dayNum}</span>
            </button>
          );
        })}
      </div>

      {viewMode === 'day' ? (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {formatDateFriendly(selectedDate)}
            </p>
            <button
              onClick={() => setShowCustomModal(true)}
              className="text-xs font-bold text-[#1C8A9E] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Bloque personalizado
            </button>
          </div>

          {SHIFT_SLOTS.map((slot) => {
            const assigned = shifts.find(
              (s) => s.date === selectedDate && s.slotId === slot.id
            );
            const isMine = assigned?.caregiverName === activeCaregiver.name;
            return (
              <div
                key={slot.id}
                className="rounded-3xl p-4 border border-slate-100 bg-white shadow-2xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-xs"
                      style={{ backgroundColor: slot.bg, color: slot.accent }}
                    >
                      {slot.label.slice(0, 3).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{slot.label}</h3>
                      <p className="text-xs text-slate-500">{slot.range}</p>
                    </div>
                  </div>

                  {assigned ? (
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                        style={{ backgroundColor: assigned.caregiverColor || '#1C8A9E' }}
                      >
                        {assigned.caregiverName}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditShift(assigned)}
                        className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-[#1C8A9E]"
                        title="Editar turno"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRelease(assigned.id)}
                        className="p-2 rounded-xl bg-slate-100 text-slate-400 hover:text-rose-500"
                        title="Liberar turno"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() =>
                        onAssign(selectedDate, slot.id, slot.label, slot.range)
                      }
                      className="px-4 py-2 rounded-xl bg-[#E0F2F7] hover:bg-[#1C8A9E] text-[#1C8A9E] hover:text-white text-xs font-bold transition active:scale-95"
                    >
                      Tomar turno
                    </button>
                  )}
                </div>

                {assigned && (
                  <div className="mt-2 pt-2 border-t border-slate-50 flex items-center justify-between">
                    <AuditBadge createdBy={assigned.createdBy} createdAt={assigned.createdAt} />
                    {!isMine && (
                      <button
                        onClick={() =>
                          onAssign(selectedDate, slot.id, slot.label, slot.range)
                        }
                        className="text-[11px] font-bold text-[#1C8A9E]"
                      >
                        Reemplazar
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {customShiftsForDay.map((cs) => (
            <div
              key={cs.id}
              className="rounded-3xl p-4 border border-slate-100 bg-[#F8FAFC] flex items-center justify-between"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">{cs.slotLabel}</h3>
                <p className="text-xs text-slate-500">{formatTimeRange12h(cs.range)}</p>
                <AuditBadge createdBy={cs.createdBy} createdAt={cs.createdAt} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-3 py-1 rounded-xl bg-[#1C8A9E] text-white text-xs font-bold">
                  {cs.caregiverName}
                </span>
                <button
                  type="button"
                  onClick={() => openEditShift(cs)}
                  className="p-1.5 text-slate-400 hover:text-[#1C8A9E]"
                  title="Editar turno"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRelease(cs.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500"
                  title="Eliminar turno"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Vista Semanal resumida */
        <div className="space-y-2.5">
          {weekDays.map((wd) => (
            <div
              key={wd.dateStr}
              onClick={() => {
                setSelectedDate(wd.dateStr);
                setViewMode('day');
              }}
              className="p-3.5 rounded-3xl bg-white border border-slate-100 shadow-2xs cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-800 capitalize">
                  {wd.dayShort} {wd.dayNum} {wd.isToday ? '• Hoy' : ''}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SHIFT_SLOTS.map((slot) => {
                  const assigned = shifts.find(
                    (s) => s.date === wd.dateStr && s.slotId === slot.id
                  );
                  return (
                    <div
                      key={slot.id}
                      className="p-2 rounded-2xl text-center"
                      style={{
                        backgroundColor: assigned ? slot.bg : '#F8FAFC',
                      }}
                    >
                      <p className="text-[10px] font-bold text-slate-500">{slot.label}</p>
                      <p className="text-xs font-extrabold text-slate-800 truncate mt-0.5">
                        {assigned ? assigned.caregiverName : 'Libre'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal bloque horario personalizado / editar turno */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleCreateOrUpdateShift}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingShift ? 'Editar Turno' : 'Bloque Personalizado'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingShift(null);
                  setShowCustomModal(false);
                }}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Nombre del bloque</label>
              <input
                type="text"
                required
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Ej. Traslado a consulta / Visita"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-600">Horario (Desde / Hasta)</label>
                <div className="flex gap-1.5">
                  {[1, 2, 4].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setEndTime(addHoursToTime(startTime, hrs))}
                      className="px-2 py-1 rounded-lg bg-[#E0F2F7] text-[#1C8A9E] text-[11px] font-bold"
                    >
                      +{hrs}h
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">Desde</span>
                  <div className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 focus-within:border-[#1C8A9E] focus-within:bg-white transition">
                    <Time12hInput value={startTime} onChange={setStartTime} compact />
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">Hasta</span>
                  <div className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 focus-within:border-[#1C8A9E] focus-within:bg-white transition">
                    <Time12hInput value={endTime} onChange={setEndTime} compact />
                  </div>
                </div>
              </div>
            </div>
            {editingShift && caregivers.length > 0 && (
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Cuidador asignado</label>
                <select
                  value={editCaregiverName}
                  onChange={(e) => setEditCaregiverName(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium"
                >
                  {caregivers.map((cg) => (
                    <option key={cg.id} value={cg.name}>
                      {cg.name} ({cg.role || 'Familiar'})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm"
            >
              {editingShift ? 'Guardar Cambios' : 'Asignarme este bloque'}
            </button>
          </form>
        </div>
      )}

      <PdfReportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="Turnos de Cuidado Familiar"
        records={shifts}
        onGenerate={(matched, label, start, end) => {
          downloadSectionPdf({
            title: 'Reporte de Turnos de Cuidado Familiar',
            patientName,
            periodLabel: label,
            summaryLines: [`Total de turnos asignados: ${matched.length}`],
            columns: ['Fecha', 'Bloque / Turno', 'Horario', 'Cuidador', 'Registrado por'],
            rows: matched.map((s) => [
              s.date || '',
              s.slotLabel || '',
              formatTimeRange12h(s.range || ''),
              s.caregiverName || '',
              s.createdBy || 'Familiar',
            ]),
            filename: `reporte-turnos-${start}-a-${end}.pdf`,
          });
        }}
      />
    </div>
  );
}

// ============================================================================
// 10. MENÚ SECUNDARIO UNIFICADO ("MÁS" + CONFIGURACIÓN)
// ============================================================================
function MoreMenuView({
  activeCaregiver,
  pendingExamsCount,
  invoices,
  caregivers = [],
  dataCounts = { liquids: 0, medications: 0, exams: 0, shifts: 0, invoices: 0 },
  medSchedules = [],
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onResetAll,
  onAddCaregiver,
  onUpdateCaregiver,
  onDeleteCaregiver,
  onNavigate,
  onSwitchUser,
}: any) {
  const totalSpent = invoices.reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0);
  const [step, setStep] = useState(0); // 0: inicial | 1: segunda advertencia | 2: confirmación escrita
  const [acceptedRisk, setAcceptedRisk] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');
  const [resetting, setResetting] = useState(false);
  const caregiversSectionRef = useRef<HTMLDivElement | null>(null);
  const schedulesSectionRef = useRef<HTMLDivElement | null>(null);
  const countsSectionRef = useRef<HTMLDivElement | null>(null);

  // Programar medicamentos desde Más
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [schName, setSchName] = useState('');
  const [schDose, setSchDose] = useState('');
  const [schDosesPerDay, setSchDosesPerDay] = useState(2);
  const [schTimes, setSchTimes] = useState<string[]>(['08:00', '20:00']);
  const [schNotes, setSchNotes] = useState('');

  const getDefaultTimes = (count: number): string[] => {
    const presets: Record<number, string[]> = {
      1: ['08:00'],
      2: ['08:00', '20:00'],
      3: ['08:00', '14:00', '20:00'],
      4: ['06:00', '12:00', '18:00', '23:00'],
      5: ['06:00', '10:00', '14:00', '18:00', '22:00'],
      6: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    };
    return (
      presets[count] ||
      Array.from({ length: count }, (_, i) => `${String((8 + i * 3) % 24).padStart(2, '0')}:00`)
    );
  };

  const handleDosesCountChange = (count: number) => {
    setSchDosesPerDay(count);
    setSchTimes((prev) => {
      const defaults = getDefaultTimes(count);
      return defaults.map((def, idx) => prev[idx] || def);
    });
  };

  const openScheduleModal = () => {
    setEditingScheduleId(null);
    setSchName('');
    setSchDose('');
    setSchDosesPerDay(2);
    setSchTimes(['08:00', '20:00']);
    setSchNotes('');
    setShowScheduleModal(true);
  };

  const openEditScheduleModal = (sch: any) => {
    const times = Array.isArray(sch.times) && sch.times.length > 0 ? sch.times : ['08:00'];
    setEditingScheduleId(sch.id);
    setSchName(sch.name || '');
    setSchDose(sch.dose || '');
    setSchDosesPerDay(times.length);
    setSchTimes(times);
    setSchNotes(sch.notes || '');
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async (e: any) => {
    e.preventDefault();
    if (!schName.trim() || !schDose.trim()) return;
    const cleanTimes = [...schTimes].filter(Boolean).sort();
    const payload = {
      name: schName.trim(),
      dose: schDose.trim(),
      dosesPerDay: cleanTimes.length,
      times: cleanTimes,
      notes: schNotes.trim(),
    };
    const ok = editingScheduleId
      ? await onUpdateSchedule(editingScheduleId, payload)
      : await onAddSchedule(payload);
    if (ok) {
      setShowScheduleModal(false);
      setEditingScheduleId(null);
    }
  };

  const totalRecords =
    dataCounts.liquids +
    dataCounts.medications +
    dataCounts.exams +
    dataCounts.shifts +
    dataCounts.invoices;

  const cancelReset = () => {
    setStep(0);
    setAcceptedRisk(false);
    setConfirmWord('');
  };

  const handleFinalReset = async () => {
    if (!acceptedRisk || confirmWord.trim().toUpperCase() !== 'BORRAR') return;
    setResetting(true);
    const ok = await onResetAll();
    setResetting(false);
    if (ok) cancelReset();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Más Opciones</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Módulos, cuidadores, medicamentos programados y sistema
        </p>
      </div>

      {/* Tarjeta unificada estilo perfil con todos los accesos */}
      <div className="cuida-card p-3 space-y-1.5">
        {/* Cabecera del cuidador activo */}
        <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-slate-900 truncate">
              {activeCaregiver?.name || 'Cuidador'}
            </p>
            <p className="text-xs text-slate-400 font-medium truncate">
              {activeCaregiver?.role || 'Familiar'} • Sesión activa
            </p>
          </div>
          <div className="p-0.5 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-indigo-500 shrink-0 shadow-xs">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-extrabold text-sm border-2 border-white"
              style={{ backgroundColor: activeCaregiver?.color || '#1C8A9E' }}
            >
              {(activeCaregiver?.name || 'C').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </div>

        {/* Todos los módulos y ajustes en un solo lugar */}
        <div className="space-y-0.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('shifts')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-100/80 hover:bg-slate-100 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-900">
              <Calendar className="w-4 h-4 text-amber-600" />
              Turnos Familiares
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <ClipboardList className="w-4 h-4 text-[#1C8A9E]" />
              Exámenes Médicos
            </span>
            {pendingExamsCount > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FDF2DC] text-amber-800 text-[11px] font-extrabold">
                {pendingExamsCount} pend.
              </span>
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Stethoscope className="w-4 h-4 text-rose-600" />
              Historia del Paciente
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Receipt className="w-4 h-4 text-emerald-700" />
              Facturas y Gastos
            </span>
            <span className="text-xs font-bold text-slate-500">${totalSpent.toFixed(2)}</span>
          </button>

          <button
            type="button"
            onClick={() => schedulesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Pill className="w-4 h-4 text-slate-600" />
              Programar Medicamentos
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                openScheduleModal();
              }}
              className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-white"
              title="Programar nuevo"
            >
              <Plus className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => caregiversSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Users className="w-4 h-4 text-slate-600" />
              Cuidadores y PINs
            </span>
            <span className="px-2.5 py-0.5 rounded-lg bg-[#86EFAC]/70 text-emerald-900 text-[11px] font-extrabold">
              ⚡ {caregivers.length} ACTIVOS
            </span>
          </button>

          <button
            type="button"
            onClick={() => countsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl hover:bg-slate-100/70 text-left transition"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Activity className="w-4 h-4 text-slate-600" />
              Registros en Base de Datos
            </span>
            <span className="text-xs font-bold text-slate-400">{totalRecords}</span>
          </button>
        </div>

        <div className="cuida-card-divider pt-1.5 mt-1.5">
          <button
            type="button"
            onClick={onSwitchUser}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl hover:bg-rose-50/70 text-left text-sm font-semibold text-slate-800 hover:text-rose-600 transition"
          >
            <LogOut className="w-4 h-4 text-slate-500" />
            Bloquear / Cambiar de Cuidador
          </button>
        </div>
      </div>

      {/* Tarjeta de Cuidadores y PINs */}
      <div ref={caregiversSectionRef} className="cuida-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-500 uppercase flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#1C8A9E]" />
              Cuidadores y PINs
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Agrega, edita o elimina accesos familiares con PIN
            </p>
          </div>
          <span className="cuida-status-done px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0">
            {caregivers.length} activos
          </span>
        </div>
        <CaregiversManager
          caregivers={caregivers}
          activeCaregiver={activeCaregiver}
          onAdd={onAddCaregiver}
          onUpdate={onUpdateCaregiver}
          onDelete={onDeleteCaregiver}
        />
      </div>

      {/* Tarjeta de Programar Medicamentos */}
      <div ref={schedulesSectionRef} className="cuida-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-500 uppercase flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-[#1C8A9E]" />
              Programar medicamentos
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Los medicamentos programados aquí aparecerán automáticamente en Medicamentos.
            </p>
          </div>
          <button
            type="button"
            onClick={openScheduleModal}
            className="cuida-btn-gradient px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1 shrink-0 active:scale-95 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Programar
          </button>
        </div>

        {medSchedules.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
            <p className="text-xs font-bold text-slate-600">No hay medicamentos programados</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Toca "+ Programar" para definir dosis y horarios diarios.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {medSchedules.map((sch: any) => (
              <div
                key={sch.id}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-slate-900 break-words">
                    {sch.name} <span className="text-[#1C8A9E]">• {sch.dose}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    <span className="text-[10px] font-bold text-slate-500 mr-1">
                      {sch.dosesPerDay || sch.times?.length || 1}x/día:
                    </span>
                    {(sch.times || []).map((t: string, i: number) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-lg bg-[#E0F2F7] text-[#1C8A9E] text-[10px] font-extrabold"
                      >
                        {formatTime12h(t)}
                      </span>
                    ))}
                  </div>
                  {sch.notes && (
                    <p className="text-[11px] text-slate-500 mt-1">{sch.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditScheduleModal(sch)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-[#1C8A9E]"
                    title="Editar horario"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSchedule(sch.id)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500"
                    title="Eliminar medicamento programado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal para programar medicamento */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSaveSchedule}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingScheduleId ? 'Editar Horario de Medicamento' : 'Programar Medicamento'}
              </h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Medicamento *
              </label>
              <input
                type="text"
                required
                value={schName}
                onChange={(e) => setSchName(e.target.value)}
                placeholder="Ej. Losartán"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Dosis por toma *
              </label>
              <input
                type="text"
                required
                value={schDose}
                onChange={(e) => setSchDose(e.target.value)}
                placeholder="Ej. 50 mg (1 tableta)"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                ¿Cuántas dosis al día?
              </label>
              <div className="grid grid-cols-6 gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => handleDosesCountChange(cnt)}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                      schDosesPerDay === cnt
                        ? 'bg-[#1C8A9E] border-[#1C8A9E] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {cnt}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                Horas de cada toma
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {schTimes.map((t, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2.5 focus-within:border-[#1C8A9E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1C8A9E]/15 transition"
                  >
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase flex items-center gap-1 mb-1">
                      <Clock className="w-3 h-3 text-[#1C8A9E]" />
                      Toma {idx + 1}
                    </span>
                    <Time12hInput
                      compact
                      value={t}
                      onChange={(val) => {
                        setSchTimes((prev) => prev.map((old, i) => (i === idx ? val : old)));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Indicaciones (opcional)
              </label>
              <input
                type="text"
                value={schNotes}
                onChange={(e) => setSchNotes(e.target.value)}
                placeholder="Ej. Tomar con comida"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className="cuida-btn-gradient w-full py-3.5 rounded-full font-bold text-sm active:scale-95 transition"
            >
              {editingScheduleId ? 'Guardar Horario' : 'Guardar y Enviar a Medicamentos'}
            </button>
          </form>
        </div>
      )}

      {/* Resumen actual en MySQL */}
      <div ref={countsSectionRef} className="cuida-card p-4 space-y-2">
        <p className="text-xs font-extrabold text-slate-500 uppercase">Registros almacenados</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
          <div className="p-2.5 rounded-2xl bg-slate-50">
            Líquidos: <strong>{dataCounts.liquids}</strong>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50">
            Medicamentos: <strong>{dataCounts.medications}</strong>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50">
            Exámenes: <strong>{dataCounts.exams}</strong>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50">
            Turnos: <strong>{dataCounts.shifts}</strong>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50 col-span-2">
            Facturas y gastos: <strong>{dataCounts.invoices}</strong>
          </div>
        </div>
      </div>

      {/* Zona de Peligro: Restablecer todos los datos en 0 */}
      <div className="p-5 rounded-3xl bg-rose-50/80 border-2 border-rose-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-rose-900">
              Restablecer todos los datos en 0
            </h2>
            <p className="text-xs text-rose-700 mt-1 leading-relaxed">
              <strong>Advertencia 1:</strong> Esta acción vaciará por completo la base de datos de
              líquidos, medicamentos, exámenes, turnos, facturas e historia del paciente.
              Los cuidadores y sus PINs se conservarán para que puedas seguir entrando.
            </p>
          </div>
        </div>

        {step === 0 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full py-3.5 rounded-full bg-rose-600 text-white text-sm font-extrabold shadow-xs active:scale-95 transition"
          >
            Restablecer todos los datos en 0
          </button>
        )}

        {step === 1 && (
          <div className="p-4 rounded-2xl bg-white border border-rose-200 space-y-3">
            <p className="text-xs font-extrabold text-rose-700 uppercase">
              ⚠️ Advertencia 2 de 3: Acción irreversible
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              Se eliminarán permanentemente <strong>{totalRecords} registros</strong> y la ficha
              médica actual en MySQL. <strong>No hay forma de recuperarlos después.</strong>
            </p>
            <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedRisk}
                onChange={(e) => setAcceptedRisk(e.target.checked)}
                className="mt-0.5 rounded border-rose-300 text-rose-600"
              />
              <span>Entiendo que todos los datos quedarán en 0 y no se pueden recuperar.</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={cancelReset}
                className="flex-1 py-2.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!acceptedRisk}
                onClick={() => setStep(2)}
                className="flex-1 py-2.5 rounded-full bg-rose-600 text-white text-xs font-bold disabled:opacity-40"
              >
                Continuar
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="p-4 rounded-2xl bg-white border-2 border-rose-400 space-y-3">
            <p className="text-xs font-extrabold text-rose-700 uppercase">
              🛑 Advertencia 3 de 3: Confirmación final
            </p>
            <p className="text-xs text-slate-700">
              Para confirmar el borrado total en la base de datos, escribe la palabra{' '}
              <strong className="text-rose-700">BORRAR</strong>:
            </p>
            <input
              type="text"
              value={confirmWord}
              onChange={(e) => setConfirmWord(e.target.value)}
              placeholder="Escribe BORRAR"
              className="w-full px-3.5 py-2.5 rounded-xl border border-rose-300 text-sm font-bold tracking-wider uppercase"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={cancelReset}
                disabled={resetting}
                className="flex-1 py-2.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={resetting || confirmWord.trim().toUpperCase() !== 'BORRAR'}
                onClick={handleFinalReset}
                className="flex-1 py-2.5 rounded-full bg-rose-700 text-white text-xs font-extrabold disabled:opacity-40"
              >
                {resetting ? 'Borrando...' : 'Sí, dejar todo en 0'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 11. MÓDULO C: EXÁMENES MÉDICOS (CHECKLIST + ARCHIVOS)
// ============================================================================
const COMMON_EXAMS_LIST = [
  'Hematología completa',
  'Perfil lipídico',
  'Glicemia en ayunas',
  'Hemoglobina glicosilada (HbA1c)',
  'Perfil renal (Urea y Creatinina)',
  'Perfil hepático',
  'Examen de orina',
  'Electrolitos séricos',
  'Perfil tiroideo (TSH)',
  'Radiografía de tórax',
  'Electrocardiograma (EKG)',
  'Ecografía abdominal',
];

function ExamsView({
  exams,
  patientName,
  onBack,
  onAdd,
  onUpdate,
  onToggleStatus,
  onAttachFile,
  onViewFile,
  onDelete,
}: any) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPresetExams, setSelectedPresetExams] = useState<string[]>([]);
  const [newExamName, setNewExamName] = useState('');
  const [newExamNotes, setNewExamNotes] = useState('');
  const [savingExams, setSavingExams] = useState(false);
  const [filter, setFilter] = useState('all'); // all | pendiente | realizado
  const [editingExam, setEditingExam] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState('pendiente');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showRealizadosCarousel, setShowRealizadosCarousel] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const togglePresetExam = (examLabel: string) => {
    setSelectedPresetExams((prev) =>
      prev.includes(examLabel) ? prev.filter((item) => item !== examLabel) : [...prev, examLabel]
    );
  };

  const openAddModal = () => {
    setSelectedPresetExams([]);
    setNewExamName('');
    setNewExamNotes('');
    setShowAddModal(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const examsToCreate = [...selectedPresetExams];
    if (newExamName.trim() && !examsToCreate.includes(newExamName.trim())) {
      examsToCreate.push(newExamName.trim());
    }
    if (examsToCreate.length === 0) return;

    setSavingExams(true);
    let allOk = true;
    for (const examTitle of examsToCreate) {
      const ok = await onAdd({
        name: examTitle,
        notes: newExamNotes.trim(),
        status: 'pendiente',
        date: getTodayStr(),
        attachment: null,
      });
      if (!ok) allOk = false;
    }
    setSavingExams(false);
    if (allOk) {
      setSelectedPresetExams([]);
      setNewExamName('');
      setNewExamNotes('');
      setShowAddModal(false);
    }
  };

  const openEditExam = (exam) => {
    setEditingExam(exam);
    setEditName(exam.name || '');
    setEditNotes(exam.notes || '');
    setEditStatus(exam.status || 'pendiente');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingExam || !editName.trim()) return;
    const ok = await onUpdate(editingExam.id, {
      name: editName.trim(),
      notes: editNotes.trim(),
      status: editStatus,
    });
    if (ok) setEditingExam(null);
  };

  const filtered = exams.filter((e) => (filter === 'all' ? true : e.status === filter));
  const realizedWithFiles = useMemo(
    () => exams.filter((e) => e.status === 'realizado' && e.attachment),
    [exams]
  );

  const openRealizadosCarousel = () => {
    setCarouselIndex(0);
    setShowRealizadosCarousel(true);
  };

  const safeCarouselIndex =
    realizedWithFiles.length > 0 ? Math.min(carouselIndex, realizedWithFiles.length - 1) : 0;
  const activeCarouselExam = realizedWithFiles[safeCarouselIndex] || null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-slate-100 text-slate-600 active:scale-95 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-slate-900 truncate">Exámenes Médicos</h1>
            <p className="text-xs text-slate-500 truncate">Pendientes, realizados y resultados</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="cuida-btn-pill px-3 py-2 rounded-full font-bold text-xs flex items-center gap-1 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="cuida-btn-gradient px-3.5 py-2 rounded-full font-bold text-xs flex items-center gap-1 active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            Agregar
          </button>
        </div>
      </div>

      {/* Filtros + Botón Realizados (Carrusel de archivos) */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="cuida-seg-track inline-flex gap-1 flex-wrap">
          {[
            { id: 'all', label: `Todos (${exams.length})` },
            { id: 'pendiente', label: 'Pendientes' },
            { id: 'realizado', label: 'Realizados' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                filter === f.id ? 'cuida-seg-active' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openRealizadosCarousel}
          className="cuida-status-done px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition shrink-0 shadow-2xs"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Realizados ({realizedWithFiles.length})
        </button>
      </div>

      {/* Lista de exámenes */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#F8FAFC] border border-dashed border-slate-200 p-8 text-center">
          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">No hay exámenes en esta vista</p>
          <p className="text-xs text-slate-400 mt-1">
            Usa el botón "+ Agregar" para seleccionar exámenes médicos.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((exam) => {
            const done = exam.status === 'realizado';
            return (
              <div
                key={exam.id}
                className="cuida-card p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleStatus(exam)}
                    className="mt-0.5 shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-bold ${
                          done ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {exam.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 shrink-0 ${
                          done ? 'cuida-status-done' : 'cuida-status-pending'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            done ? 'bg-emerald-500' : 'border border-dashed border-sky-500'
                          }`}
                        />
                        {done ? 'Realizado' : 'Pendiente'}
                      </span>
                    </div>
                    {exam.notes && (
                      <p className="text-xs text-slate-500 mt-0.5">{exam.notes}</p>
                    )}
                    <AuditBadge createdBy={exam.createdBy} createdAt={exam.createdAt} />
                  </div>
                </div>

                {/* Acciones de resultado (Foto / PDF) */}
                <div className="cuida-card-divider pt-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="cuida-btn-upload px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-white transition">
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      {exam.attachment ? 'Cambiar' : 'Adjuntar'}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            onAttachFile(exam, e.target.files[0]);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => openEditExam(exam)}
                      className="p-2 rounded-full text-slate-400 hover:text-[#1C8A9E] hover:bg-white/80 transition"
                      title="Editar examen"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(exam.id)}
                      className="p-2 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
                      title="Eliminar examen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {exam.attachment && (
                    <button
                      type="button"
                      onClick={() => onViewFile(exam.attachment)}
                      className="cuida-pill-sky px-4 py-1.5 rounded-full text-white text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Ver
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal para agregar exámenes en forma de check */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleAdd}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Agregar Exámenes</h3>
                <p className="text-xs text-slate-500">Marca los exámenes que deseas agregar</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase mb-2">
                Exámenes frecuentes ({selectedPresetExams.length} seleccionados)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {COMMON_EXAMS_LIST.map((examLabel) => {
                  const checked = selectedPresetExams.includes(examLabel);
                  return (
                    <button
                      key={examLabel}
                      type="button"
                      onClick={() => togglePresetExam(examLabel)}
                      className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition active:scale-[0.98] ${
                        checked
                          ? 'bg-[#E0F2F7] border-[#1C8A9E] text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border transition ${
                          checked
                            ? 'bg-[#1C8A9E] border-[#1C8A9E] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="text-xs font-bold leading-snug">{examLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Otro examen (opcional)
              </label>
              <input
                type="text"
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                placeholder="Ej. Resonancia magnética cerebral"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#1C8A9E]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                Nota o indicación (opcional)
              </label>
              <input
                type="text"
                value={newExamNotes}
                onChange={(e) => setNewExamNotes(e.target.value)}
                placeholder="Ej. En ayunas, llevar orden médica"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#1C8A9E]"
              />
            </div>

            <button
              type="submit"
              disabled={savingExams || (selectedPresetExams.length === 0 && !newExamName.trim())}
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm shadow-md active:scale-95 transition disabled:opacity-40"
            >
              {savingExams
                ? 'Guardando...'
                : `Agregar (${selectedPresetExams.length + (newExamName.trim() ? 1 : 0)})`}
            </button>
          </form>
        </div>
      )}

      {/* Modal Carrusel de Archivos de Exámenes Realizados */}
      {showRealizadosCarousel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto modal-sheet-enter">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Exámenes Realizados</h3>
                <p className="text-xs text-slate-500">
                  Toca cualquier foto o PDF para verlo completo y descargarlo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRealizadosCarousel(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {realizedWithFiles.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center space-y-2">
                <FileText className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">
                  Sin archivos en exámenes realizados
                </p>
                <p className="text-xs text-slate-500">
                  Marca un examen como realizado y adjunta una foto o PDF para explorarlo aquí en carrusel.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Tarjeta activa del carrusel */}
                {activeCarouselExam && (
                  <div className="rounded-3xl bg-slate-50 border border-slate-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onViewFile(activeCarouselExam.attachment)}
                      className="w-full block text-left group relative focus:outline-none"
                    >
                      {activeCarouselExam.attachment.type === 'application/pdf' ? (
                        <div className="h-64 bg-gradient-to-br from-[#E0F2F7] to-slate-100 flex flex-col items-center justify-center p-4 relative">
                          <iframe
                            src={activeCarouselExam.attachment.dataUrl}
                            title={activeCarouselExam.attachment.name || activeCarouselExam.name}
                            className="w-full h-full rounded-2xl bg-white pointer-events-none border border-slate-200"
                          />
                          <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/80 text-white text-[11px] font-bold flex items-center gap-1.5 shadow">
                            <Eye className="w-3.5 h-3.5" />
                            Abrir PDF completo
                          </div>
                        </div>
                      ) : (
                        <div className="h-64 bg-slate-900 flex items-center justify-center relative overflow-hidden">
                          <img
                            src={activeCarouselExam.attachment.dataUrl}
                            alt={activeCarouselExam.attachment.name || activeCarouselExam.name}
                            className="w-full h-full object-contain"
                          />
                          <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/80 text-white text-[11px] font-bold flex items-center gap-1.5 shadow">
                            <Eye className="w-3.5 h-3.5" />
                            Ver imagen completa
                          </div>
                        </div>
                      )}
                    </button>

                    <div className="p-3.5 bg-white flex items-center justify-between gap-2 border-t border-slate-100">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {activeCarouselExam.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {activeCarouselExam.attachment.name || 'Archivo adjunto'} •{' '}
                          {(activeCarouselExam.date || activeCarouselExam.createdAt || '').slice(0, 10)}
                        </p>
                      </div>
                      <a
                        href={activeCarouselExam.attachment.dataUrl}
                        download={
                          activeCarouselExam.attachment.name ||
                          `${activeCarouselExam.name || 'examen'}`
                        }
                        className="px-3 py-2 rounded-xl bg-[#1C8A9E] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Descargar
                      </a>
                    </div>
                  </div>
                )}

                {/* Controles del carrusel */}
                {realizedWithFiles.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((prev) =>
                          prev <= 0 ? realizedWithFiles.length - 1 : prev - 1
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Anterior
                    </button>
                    <span className="text-xs font-extrabold text-slate-600">
                      {safeCarouselIndex + 1} / {realizedWithFiles.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((prev) =>
                          prev >= realizedWithFiles.length - 1 ? 0 : prev + 1
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 active:scale-95"
                    >
                      Siguiente
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Miniaturas deslizables del carrusel */}
                <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
                  {realizedWithFiles.map((item, idx) => {
                    const isActive = idx === safeCarouselIndex;
                    const isPdf = item.attachment?.type === 'application/pdf';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCarouselIndex(idx)}
                        className={`snap-start shrink-0 w-24 p-2 rounded-2xl border text-left transition ${
                          isActive
                            ? 'border-[#1C8A9E] bg-[#E0F2F7]/60'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="h-12 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center mb-1">
                          {isPdf ? (
                            <FileText className="w-6 h-6 text-[#1C8A9E]" />
                          ) : (
                            <img
                              src={item.attachment.dataUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <p className="text-[10px] font-bold text-slate-800 truncate">{item.name}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {editingExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Editar Examen</h3>
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Nombre del examen *</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Notas</label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Estado</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium"
              >
                <option value="pendiente">Pendiente</option>
                <option value="realizado">Realizado</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm"
            >
              Guardar Cambios
            </button>
          </form>
        </div>
      )}

      <PdfReportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="Exámenes Médicos"
        records={exams}
        onGenerate={(matched, label, start, end) => {
          const doneCount = matched.filter((e) => e.status === 'realizado').length;
          const pendingCount = matched.length - doneCount;
          downloadSectionPdf({
            title: 'Reporte de Exámenes Médicos',
            patientName,
            periodLabel: label,
            summaryLines: [
              `Total: ${matched.length}   |   Realizados: ${doneCount}   |   Pendientes: ${pendingCount}`,
            ],
            columns: ['Fecha', 'Examen', 'Estado', 'Notas', 'Adjunto', 'Registrado por'],
            rows: matched.map((e) => [
              (e.date || e.createdAt || '').slice(0, 10),
              e.name || '',
              e.status === 'realizado' ? 'Realizado' : 'Pendiente',
              e.notes || '—',
              e.attachment ? 'Sí' : 'No',
              e.createdBy || 'Familiar',
            ]),
            filename: `reporte-examenes-${start}-a-${end}.pdf`,
          });
        }}
      />
    </div>
  );
}

// ============================================================================
// 12. MÓDULO D: HISTORIA DEL PACIENTE
// ============================================================================
function HistoryView({ patient, onBack, onSave }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(patient);

  useEffect(() => {
    if (!editing) {
      setForm(patient);
    }
  }, [patient, editing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSave(form);
    if (ok) setEditing(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-slate-100 text-slate-600"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Historia Médica</h1>
            <p className="text-xs text-slate-500">Ficha centralizada del paciente</p>
          </div>
        </div>
        {!editing && (
          <button
            onClick={() => {
              setForm(patient);
              setEditing(true);
            }}
            className="px-3.5 py-2 rounded-2xl bg-[#E0F2F7] text-[#1C8A9E] text-xs font-bold flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" /> Editar
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {[
            { key: 'fullName', label: 'Nombre completo' },
            { key: 'age', label: 'Edad' },
            { key: 'birthDate', label: 'Fecha de nacimiento', type: 'date' },
            { key: 'bloodType', label: 'Tipo de sangre' },
            { key: 'weight', label: 'Peso' },
            { key: 'height', label: 'Talla / Estatura' },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-xs font-bold text-slate-600 block mb-1">{f.label}</label>
              <input
                type={f.type || 'text'}
                value={form[f.key] || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
          ))}

          {[
            { key: 'allergies', label: 'Alergias' },
            { key: 'diagnoses', label: 'Diagnósticos actuales' },
            { key: 'doctors', label: 'Médicos tratantes y teléfonos' },
            { key: 'emergencyContacts', label: 'Teléfonos de emergencia' },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-xs font-bold text-slate-600 block mb-1">{f.label}</label>
              <textarea
                rows={2}
                value={form[f.key] || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
          ))}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setForm(patient);
                setEditing(false);
              }}
              className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm"
            >
              Guardar Ficha
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Encabezado de ficha */}
          <div className="p-5 rounded-3xl bg-[#DCF2F7] flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{patient.fullName}</h2>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                {patient.age} • Nac: {patient.birthDate || '—'}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white text-center shadow-2xs">
              <p className="text-[10px] font-bold text-slate-400">SANGRE</p>
              <p className="text-lg font-extrabold text-rose-600">{patient.bloodType || '—'}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-3xl bg-[#E1F7E3]">
              <p className="text-xs font-semibold text-slate-600">Peso</p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">{patient.weight || '—'}</p>
            </div>
            <div className="p-4 rounded-3xl bg-[#E4ECF7]">
              <p className="text-xs font-semibold text-slate-600">Talla</p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">{patient.height || '—'}</p>
            </div>
          </div>

          <div className="p-4 rounded-3xl bg-[#F5E1E1]/70 border border-rose-100">
            <p className="text-xs font-extrabold text-rose-700 uppercase tracking-wider mb-1">
              Alergias
            </p>
            <p className="text-sm font-semibold text-slate-800 whitespace-pre-line">
              {patient.allergies || 'Ninguna registrada'}
            </p>
          </div>

          <div className="p-4 rounded-3xl bg-white border border-slate-100 space-y-3">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Diagnósticos actuales</p>
              <p className="text-sm text-slate-800 mt-1 whitespace-pre-line">
                {patient.diagnoses || '—'}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase">Médicos tratantes</p>
              <p className="text-sm text-slate-800 mt-1 whitespace-pre-line">
                {patient.doctors || '—'}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#1C8A9E]" /> Teléfonos de emergencia
              </p>
              <p className="text-sm font-semibold text-slate-900 mt-1 whitespace-pre-line">
                {patient.emergencyContacts || '—'}
              </p>
            </div>
          </div>

          {patient.updatedBy && (
            <AuditBadge createdBy={patient.updatedBy} createdAt={patient.updatedAt} />
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 13. MÓDULO F: FACTURAS Y CONTROL DE GASTOS
// ============================================================================
function InvoicesView({ invoices, patientName, onBack, onAdd, onUpdate, onViewFile, onDelete }: any) {
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [category, setCategory] = useState('Medicamentos');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const currentMonthPrefix = getTodayStr().slice(0, 7); // YYYY-MM
  const monthlyTotal = useMemo(
    () =>
      invoices
        .filter((i) => (i.date || '').startsWith(currentMonthPrefix))
        .reduce((acc, i) => acc + (Number(i.amount) || 0), 0),
    [invoices, currentMonthPrefix]
  );
  const historicalTotal = useMemo(
    () => invoices.reduce((acc, i) => acc + (Number(i.amount) || 0), 0),
    [invoices]
  );

  const openAddModal = () => {
    setEditingInvoice(null);
    setConcept('');
    setAmount('');
    setDate(getTodayStr());
    setCategory('Medicamentos');
    setSelectedFile(null);
    setShowModal(true);
  };

  const openEditModal = (inv) => {
    setEditingInvoice(inv);
    setConcept(inv.concept || '');
    setAmount(String(inv.amount || ''));
    setDate(inv.date || getTodayStr());
    setCategory(inv.category || 'Medicamentos');
    setSelectedFile(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!concept.trim() || !numeric || numeric <= 0) return;
    setSaving(true);
    let ok = false;
    if (editingInvoice) {
      let attachment = editingInvoice.attachment || null;
      if (selectedFile) {
        try {
          attachment = await processUploadedFile(selectedFile);
        } catch {
          setSaving(false);
          return;
        }
      }
      ok = await onUpdate(editingInvoice.id, {
        concept: concept.trim(),
        amount: numeric,
        date,
        category,
        attachment,
      });
    } else {
      ok = await onAdd(
        { concept: concept.trim(), amount: numeric, date, category },
        selectedFile
      );
    }
    setSaving(false);
    if (ok) {
      setEditingInvoice(null);
      setConcept('');
      setAmount('');
      setSelectedFile(null);
      setShowModal(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2.5 rounded-2xl bg-slate-100 text-slate-600">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Facturas y Gastos</h1>
            <p className="text-xs text-slate-500">Control financiero del tratamiento</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="px-3 py-2.5 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1 hover:bg-slate-200 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-2.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-xs flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Gasto
          </button>
        </div>
      </div>

      {/* Acumulados */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-3xl bg-[#E0F2F7]">
          <p className="text-xs font-semibold text-slate-600">Gasto este mes</p>
          <p className="text-2xl font-extrabold text-[#1C8A9E] mt-1">
            ${monthlyTotal.toFixed(2)}
          </p>
        </div>
        <div className="p-4 rounded-3xl bg-[#E1F7E3]">
          <p className="text-xs font-semibold text-slate-600">Total histórico</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            ${historicalTotal.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Lista de facturas */}
      {invoices.length === 0 ? (
        <div className="rounded-3xl bg-[#F8FAFC] border border-dashed border-slate-200 p-8 text-center">
          <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">Sin facturas cargadas</p>
          <p className="text-xs text-slate-400 mt-1">
            Registra comprobantes de farmacia, laboratorio o consultas médicas.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => {
            const catStyle =
              EXPENSE_CATEGORIES.find((c) => c.id === inv.category) || EXPENSE_CATEGORIES[3];
            return (
              <div
                key={inv.id}
                className="p-4 rounded-3xl bg-white border border-slate-100 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className="inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold mb-1"
                      style={{ backgroundColor: catStyle.color, color: catStyle.text }}
                    >
                      {inv.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{inv.concept}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateFriendly(inv.date)}
                    </p>
                    <AuditBadge createdBy={inv.createdBy} createdAt={inv.createdAt} />
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold text-slate-900">
                      ${Number(inv.amount).toFixed(2)}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-2">
                      {inv.attachment && (
                        <button
                          type="button"
                          onClick={() => onViewFile(inv.attachment)}
                          className="p-1.5 rounded-xl bg-[#E0F2F7] text-[#1C8A9E]"
                          title="Ver comprobante"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(inv)}
                        className="p-1.5 text-slate-300 hover:text-[#1C8A9E]"
                        title="Editar factura"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(inv.id)}
                        className="p-1.5 text-slate-300 hover:text-rose-500"
                        title="Eliminar factura"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal nuevo gasto */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center modal-backdrop-enter">
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 modal-sheet-enter"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingInvoice ? 'Editar Factura / Gasto' : 'Registrar Factura / Gasto'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Concepto *</label>
              <input
                type="text"
                required
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Ej. Compra de Losartán / Perfil 20"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Monto ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Fecha</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">Categoría</label>
              <div className="grid grid-cols-2 gap-2">
                {EXPENSE_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`py-2.5 rounded-2xl text-xs font-bold border transition ${
                      category === c.id
                        ? 'bg-[#E0F2F7] border-[#1C8A9E] text-[#1C8A9E]'
                        : 'bg-slate-50 border-slate-100 text-slate-600'
                    }`}
                  >
                    {c.id}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1.5">
                Comprobante (Foto o PDF)
              </label>
              <label className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center gap-2 text-xs font-bold text-slate-600 cursor-pointer hover:border-[#1C8A9E]">
                <Paperclip className="w-4 h-4 text-[#1C8A9E]" />
                {selectedFile ? selectedFile.name : 'Adjuntar foto o PDF del recibo'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-[#1C8A9E] text-white font-bold text-sm disabled:opacity-60"
            >
              {saving ? 'Guardando...' : editingInvoice ? 'Guardar Cambios' : 'Guardar Gasto'}
            </button>
          </form>
        </div>
      )}

      <PdfReportModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="Facturas y Gastos"
        records={invoices}
        onGenerate={(matched, label, start, end) => {
          const periodTotal = matched.reduce((acc, i) => acc + (Number(i.amount) || 0), 0);
          downloadSectionPdf({
            title: 'Reporte de Facturas y Gastos',
            patientName,
            periodLabel: label,
            summaryLines: [
              `Comprobantes: ${matched.length}   |   Total del período: $${periodTotal.toFixed(2)}`,
            ],
            columns: ['Fecha', 'Categoría', 'Concepto', 'Monto ($)', 'Comprobante', 'Registrado por'],
            rows: matched.map((i) => [
              i.date || '',
              i.category || '',
              i.concept || '',
              `$${Number(i.amount || 0).toFixed(2)}`,
              i.attachment ? 'Sí' : 'No',
              i.createdBy || 'Familiar',
            ]),
            filename: `reporte-facturas-${start}-a-${end}.pdf`,
          });
        }}
      />
    </div>
  );
}

// ============================================================================
// 14. GESTIÓN DE CUIDADORES (REUTILIZABLE) Y CONFIGURACIÓN (RESET EN 0)
// ============================================================================
function CaregiversManager({ caregivers, activeCaregiver, onAdd, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [pin, setPin] = useState('');
  const [color, setColor] = useState('#1C8A9E');

  const COLORS = ['#1C8A9E', '#E68A3E', '#7C65B5', '#15803D', '#BE123C', '#2563EB'];

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setPin('');
    setColor('#1C8A9E');
  };

  const startEdit = (cg) => {
    setEditingId(cg.id);
    setName(cg.name);
    setRole(cg.role || '');
    setPin(cg.pin);
    setColor(cg.color || '#1C8A9E');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !/^\d{4}$/.test(pin)) return;
    const payload = { name: name.trim(), role: role.trim() || 'Familiar', pin, color };
    const ok = editingId
      ? await onUpdate(editingId, payload)
      : await onAdd(payload);
    if (ok) resetForm();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-3xl bg-[#F8FAFC] border border-slate-100 space-y-3"
      >
        <p className="text-xs font-extrabold text-slate-700 uppercase">
          {editingId ? 'Editar cuidador y PIN' : 'Agregar nuevo cuidador'}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre *"
            className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm"
          />
          <input
            type="text"
            required
            maxLength={4}
            pattern="\d{4}"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="PIN (4 dígitos) *"
            className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm font-bold tracking-widest"
          />
        </div>
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Parentesco o rol (ej. Hija, Enfermera)"
          className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm"
        />

        <div className="flex items-center justify-between pt-1">
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full transition ${
                  color === c ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#1C8A9E] text-white text-xs font-bold"
            >
              {editingId ? 'Guardar' : 'Agregar'}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-2.5">
        {caregivers.map((cg) => (
          <div
            key={cg.id}
            className="p-4 rounded-3xl bg-white border border-slate-100 shadow-2xs flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-2xl text-white font-extrabold flex items-center justify-center"
                style={{ backgroundColor: cg.color || '#1C8A9E' }}
              >
                {cg.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{cg.name}</p>
                  {activeCaregiver.id === cg.id && (
                    <span className="px-2 py-0.5 rounded-lg bg-[#E1F7E3] text-emerald-700 text-[10px] font-bold">
                      Tú
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {cg.role || 'Familiar'} • PIN: <strong className="tracking-widest">{cg.pin}</strong>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => startEdit(cg)}
                className="p-2 rounded-xl text-slate-400 hover:text-[#1C8A9E] hover:bg-slate-50"
                title="Editar cuidador o cambiar PIN"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(cg)}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                title="Eliminar cuidador"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

