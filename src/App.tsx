/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CreditCard, 
  CheckCircle2, 
  Calendar, 
  MessageCircle, 
  Video, 
  Phone, 
  Mail, 
  User, 
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe,
  ChevronRight,
  Smartphone,
  Monitor,
  Link as LinkIcon,
  Waves,
  Code,
  TrendingUp,
  Cpu,
  RefreshCw,
  Headphones,
  ShoppingBag,
  Layers,
  Banknote,
  Terminal,
  Settings,
  Lock,
  LogOut,
  Trash2,
  Search,
  Clock,
  Download,
  Sun,
  Moon
} from 'lucide-react';
import { db, auth, googleProvider, collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, signInWithPopup, deleteDoc, doc, handleFirestoreError, OperationType } from './firebase';
import { getDocFromServer } from 'firebase/firestore';
import emailjs from '@emailjs/browser';

// Net Pay Brand Colors
const COLORS = {
  navy: '#002855',
  orange: '#FF6B00',
  blue: '#0072CE',
  lightGray: '#F4F7F9'
};

export default function App() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    date: '',
    time: ''
  });

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("Firebase connection established successfully.");
      } catch (error: any) {
        console.error("Firebase connection test details:", error);
      }
    };
    testConnection();
  }, []);

  const [isAdminView, setIsAdminView] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [user, setUser] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const ADMIN_SECRET = "NetPay2026"; // Clave solicitada

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isAdminView && user && user.email === 'israelvandyck@gmail.com') {
      const path = 'registrations';
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRegistrations(docs);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      });
      return () => unsubscribe();
    }
  }, [isAdminView, user]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminKey === ADMIN_SECRET) {
      setLoading(true);
      try {
        let currentUser = user;
        if (!currentUser) {
          const result = await signInWithPopup(auth, googleProvider);
          currentUser = result.user;
        }
        
        if (currentUser && currentUser.email === 'israelvandyck@gmail.com') {
          setIsAdminView(true);
          setShowAdminLogin(false);
          setAdminKey('');
        } else {
          alert(`El correo ${currentUser?.email || 'desconocido'} no está autorizado.`);
          await auth.signOut();
        }
      } catch (error) {
        console.error("Login error:", error);
        alert("Error de autenticación: Asegúrate de completar el inicio de sesión con Google.");
      } finally {
        setLoading(false);
      }
    } else {
      alert("Clave de acceso incorrecta.");
    }
  };

  const sendEmailNotification = async (templateData: any, templateId: string) => {
    const serviceId = (import.meta as any).env.VITE_EMAILJS_SERVICE_ID;
    const publicKey = (import.meta as any).env.VITE_EMAILJS_PUBLIC_KEY;
    
    if (!serviceId || !publicKey || !templateId) {
      console.warn("EmailJS credentials missing. Notification not sent.");
      return;
    }

    try {
      await emailjs.send(serviceId, templateId, templateData, publicKey);
      console.log("Email notification sent successfully.");
    } catch (error) {
      console.error("Failed to send email:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Attempting to submit form:", formData);
    setLoading(true);
    const path = 'registrations';
    try {
      const docRef = await addDoc(collection(db, path), {
        ...formData,
        createdAt: serverTimestamp()
      });
      console.log("Document added with ID:", docRef.id);
      
      setIsSubmitted(true);
      setFormData({ name: '', phone: '', email: '', date: '', time: '' });
      setLoading(false);

      // Send confirmation email to user (No-await)
      const templateId = (import.meta as any).env.VITE_EMAILJS_REGISTER_TEMPLATE_ID;
      if (templateId) {
        sendEmailNotification({
          to_name: formData.name,
          to_email: formData.email,
          appointment_date: formData.date,
          appointment_time: formData.time,
          message: "Gracias por registrarte en Net Pay. Hemos agendado tu plática de negocios."
        }, templateId).catch(err => console.error("Optional email failed:", err));
      }

      setTimeout(() => setIsSubmitted(false), 5000);
    } catch (error) {
      setLoading(false);
      console.error("Submission error details:", error);
      alert(`Error al guardar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };


  const handleDelete = async (id: string) => {
    const regToDelete = registrations.find(r => r.id === id);
    if (window.confirm("¿Estás seguro de eliminar este registro?")) {
      const path = `registrations/${id}`;
      try {
        await deleteDoc(doc(db, 'registrations', id));
        
        // Notify admin about deletion
        if (regToDelete) {
          sendEmailNotification({
            admin_email: 'israelvandyck@gmail.com',
            deleted_user_name: regToDelete.name,
            deleted_user_email: regToDelete.email,
            deletion_time: new Date().toLocaleString(),
            message: "Un registro ha sido eliminado del sistema de Net Pay."
          }, (import.meta as any).env.VITE_EMAILJS_DELETE_TEMPLATE_ID);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  };

  const exportToCSV = () => {
    if (registrations.length === 0) return;
    
    const headers = ["ID", "Nombre", "Email", "Teléfono", "Fecha Cita", "Hora", "Fecha Registro"];
    const rows = registrations.map(reg => [
      reg.id,
      reg.name,
      reg.email,
      reg.phone,
      reg.date,
      reg.time,
      reg.createdAt?.toDate ? reg.createdAt.toDate().toLocaleString() : 'N/A'
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `registros_netpay_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const differentiators = [
    {
      title: "98% de Aprobación",
      desc: "Niveles de aceptación aproximadamente 3 puntos por encima del promedio del mercado.",
      icon: <CheckCircle2 className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      title: "Conexiones Directas",
      desc: "Operación sin intermediarios mediante conexiones directas con los mayores emisores.",
      icon: <Cpu className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      title: "Sustitución <24h",
      desc: "Reemplazo de terminales garantizado y procesos de sustitución rápidos ante incidentes.",
      icon: <RefreshCw className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      title: "Servicio Enterprise",
      desc: "Atención especializada para operaciones complejas con monitoreo constante y equipo dedicado.",
      icon: <Headphones className="w-6 h-6 text-[#FF6B00]" />
    }
  ];

  const hardwareSolutions = [
    {
      name: "NetPay Smart / Smart+",
      desc: "Terminales de nueva generación con doble pantalla táctil y conectividad Wi-Fi dual.",
      icon: <Smartphone className="w-6 h-6 text-[#002855]" />
    },
    {
      name: "NetPay Go",
      desc: "Solución ultra compacta y ligera para entregas a domicilio y ventas ambulantes.",
      icon: <Zap className="w-6 h-6 text-[#002855]" />
    },
    {
      name: "NetPay Station",
      desc: "Diseñada para retail de alto volumen, con pantalla HD de 8\" y cámara para cobros fluidos.",
      icon: <Monitor className="w-6 h-6 text-[#002855]" />
    },
    {
      name: "Solución Kiosk",
      desc: "Estructura antivandálica (IK10) para operar 24/7 en entornos desatendidos como estacionamientos.",
      icon: <Layers className="w-6 h-6 text-[#002855]" />
    }
  ];

  const digitalSolutions = [
    {
      name: "NetPay Checkout",
      desc: "Formulario de pago personalizable para sitios web con herramientas antifraude (3D Secure).",
      icon: <ShoppingBag className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      name: "NetPay Loop",
      desc: "Sistema de cobros recurrentes y suscripciones automatizadas con validación inteligente.",
      icon: <RefreshCw className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      name: "NetPay Link",
      desc: "Generación de enlaces de pago seguros para compartir por chat, redes sociales o correo.",
      icon: <LinkIcon className="w-6 h-6 text-[#FF6B00]" />
    },
    {
      name: "OXXO PAY",
      desc: "Permite recibir pagos en efectivo en más de 24,000 tiendas OXXO con confirmación instantánea.",
      icon: <Banknote className="w-6 h-6 text-[#FF6B00]" />
    }
  ];

  const valueServices = [
    {
      name: "NetPay Manager",
      desc: "Portal gratuito para administración centralizada, conciliación diaria y gestión de sucursales.",
      icon: <Monitor className="w-6 h-6 text-[#0072CE]" />
    },
    {
      name: "Adelanto de Ventas",
      desc: "Obtención de capital de trabajo que se paga conforme el negocio genera ventas de manera flexible.",
      icon: <TrendingUp className="w-6 h-6 text-[#0072CE]" />
    },
    {
      name: "Servicios en Terminal",
      desc: "Recargas de tiempo aire, pago de servicios y aceptación de pagos en moneda extranjera.",
      icon: <Terminal className="w-6 h-6 text-[#0072CE]" />
    },
    {
      name: "Integración API",
      desc: "Automatización operativa total mediante la sincronización en tiempo real con sistemas ERP.",
      icon: <Code className="w-6 h-6 text-[#0072CE]" />
    }
  ];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${isDark ? 'dark bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      {/* Navbar */}
      <nav className="fixed top-0 z-50 w-full px-6 py-4 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-sm dark:shadow-gray-800">
        <div className="flex items-center justify-between mx-auto max-w-7xl">
            <div className="flex items-center gap-2">
              <img 
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_xNqO-u_c6_Wc0q8Yf_uU2M9TqC9o2_xUqA&s" 
                alt="Net Pay Logo" 
                className="h-10 w-auto rounded-lg shadow-sm" 
                onError={(e) => {
                  e.currentTarget.src = "https://avatars.githubusercontent.com/u/10495914?s=200&v=4";
                }} 
              />
              <div className="flex flex-col">
                <span className="text-2xl font-bold tracking-tight text-[#002855] dark:text-white leading-none">NET<span className="text-[#FF6B00]">PAY</span></span>
                <span className="text-[10px] font-bold text-[#0072CE] tracking-[0.2em] uppercase">Ecosistema Solidario</span>
              </div>
            </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-[#002855] dark:text-gray-300">
            <a href="#beneficios" className="hover:text-[#FF6B00] transition-colors">Beneficios</a>
            <a href="#registro" className="px-5 py-2 bg-[#002855] text-white rounded-full hover:bg-[#001d3d] transition-colors">Agendar Cita</a>
            <button 
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-[#002855] dark:text-[#FF6B00] hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
              aria-label="Toggle Dark Mode"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            {isAdminView ? (
              <button onClick={() => setIsAdminView(false)} className="flex items-center gap-1 text-[#FF6B00] font-bold">
                <LogOut className="w-4 h-4" /> Salir Admin
              </button>
            ) : (
              <button 
                onClick={() => setShowAdminLogin(true)}
                className="flex items-center gap-2 text-gray-400 hover:text-[#002855] transition-colors"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </nav>

      {isAdminView ? (
        <div className="pt-32 pb-20 px-6 mx-auto max-w-7xl">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden"
          >
            <div className="p-8 bg-[#002855] text-white flex justify-between items-center">
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <ShieldCheck className="w-8 h-8 text-[#FF6B00]" />
                  Panel Administrativo
                </h2>
                <p className="text-blue-100/60 mt-1">Gestión de registros y clientes potenciales</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Buscar cliente..." 
                    className="pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl focus:bg-white focus:text-gray-900 transition-all outline-none text-white placeholder:text-gray-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button 
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-[#FF6B00] border border-white/20 hover:border-[#FF6B00] rounded-xl text-white font-bold transition-all"
                >
                  <Download className="w-5 h-5" />
                  Exportar CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800 text-gray-400 text-xs font-bold uppercase tracking-wider">
                    <th className="px-8 py-4">Cliente</th>
                    <th className="px-8 py-4">Contacto</th>
                    <th className="px-8 py-4">Cita Agendada</th>
                    <th className="px-8 py-4">Fecha Registro</th>
                    <th className="px-8 py-4">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                  {registrations.filter(r => 
                    r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                    r.email.toLowerCase().includes(searchTerm.toLowerCase())
                  ).map((reg) => (
                    <tr key={reg.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="font-bold text-[#002855] dark:text-gray-100">{reg.name}</div>
                        <div className="text-xs text-gray-400">ID: {reg.id.slice(0,8)}</div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Mail className="w-4 h-4 text-gray-300" /> {reg.email}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Phone className="w-4 h-4 text-gray-300" /> {reg.phone}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-sm font-medium">
                        <div className="flex items-center gap-2 text-[#002855] dark:text-gray-200">
                          <Calendar className="w-4 h-4 text-[#FF6B00]" /> {reg.date}
                        </div>
                        <div className="flex items-center gap-2 text-gray-400">
                          <Clock className="w-4 h-4 text-[#0072CE]" /> {reg.time}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-xs text-gray-400">
                        {reg.createdAt?.toDate ? reg.createdAt.toDate().toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex gap-2">
                          <a href={`https://wa.me/52${reg.phone}`} target="_blank" rel="noopener noreferrer" className="p-2 text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"><MessageCircle className="w-5 h-5"/></a>
                          <button onClick={() => handleDelete(reg.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"><Trash2 className="w-5 h-5"/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {registrations.length === 0 && (
                <div className="py-20 text-center text-gray-400 italic">
                  No hay registros disponibles.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      ) : (
        <>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-[#002855]">
        {/* Background Images with Transparency/Overlay */}
        <div className="absolute inset-0 z-0">
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20 mix-blend-overlay pointer-events-none"
            style={{ 
              backgroundImage: 'url("https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1920&q=40")',
            }} 
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#002855] via-[#002855]/95 to-transparent" />
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,#0072CE_0%,transparent_50%)] opacity-40" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_70%,#FF6B00_0%,transparent_50%)] opacity-20" />
        </div>
        
        <div className="relative z-10 px-6 mx-auto max-w-7xl lg:flex lg:items-center lg:gap-12">
          <div className="lg:w-1/2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-block px-4 py-1 mb-6 text-xs font-bold tracking-widest text-[#FF6B00] uppercase bg-white/10 rounded-full">
                Impulsando tu Negocio
              </span>
              <h1 className="mb-6 text-5xl font-extrabold leading-tight text-white lg:text-6xl">
                El futuro de los pagos <br />
                <span className="text-[#00A3FF]">está aquí.</span>
              </h1>
              <p className="mb-10 text-lg text-blue-100 max-w-xl">
                Descubre el nuevo ecosistema de pagos de Net Pay. Diseñado para simplificar tus cobros y potenciar el crecimiento de tus sucursales y empresas.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="#registro" className="px-8 py-4 text-white font-bold bg-[#FF6B00] rounded-xl hover:bg-[#e66000] shadow-lg shadow-orange-900/20 transition-all flex items-center gap-2">
                  Agendar Cita <ArrowRight className="w-5 h-5" />
                </a>
                <a href="#beneficios" className="px-8 py-4 text-white font-bold bg-white/10 border border-white/20 rounded-xl hover:bg-white/20 transition-all">
                  Ver Beneficios
                </a>
              </div>
            </motion.div>
          </div>
          
          <div className="hidden lg:block lg:w-1/2">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-[#00A3FF] blur-3xl opacity-20 rounded-full" />
              <img 
                src="https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=1200&q=80" 
                alt="Empresarios Net Pay" 
                className="relative rounded-3xl shadow-2xl border border-white/10 object-cover w-full h-[450px]"
              />
              <div className="absolute bottom-6 -left-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-[240px]">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="font-bold text-sm">Pago Exitoso</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Transacción procesada en tiempo real con Net Pay.</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Benefits Section - Differentiators */}
      <section id="beneficios" className="py-24 bg-[#F4F7F9] dark:bg-gray-800/50">
        <div className="px-6 mx-auto max-w-7xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <span className="text-[#FF6B00] font-bold tracking-widest text-xs uppercase mb-2 block">Diferenciadores</span>
            <h2 className="mb-4 text-3xl font-bold text-[#002855] dark:text-white lg:text-4xl">¿Por qué elegir Net Pay?</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto italic">
              "El ecosistema integral de pagos diseñado para impulsar el crecimiento de tu negocio."
            </p>
          </motion.div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {differentiators.map((b, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="p-8 bg-white dark:bg-gray-900 rounded-3xl shadow-sm hover:shadow-xl transition-all border border-gray-100 dark:border-gray-700 group"
              >
                <div className="mb-6 p-4 bg-[#F4F7F9] dark:bg-gray-800 rounded-2xl inline-block group-hover:bg-[#FF6B00]/10 transition-colors">
                  {b.icon}
                </div>
                <h3 className="mb-3 text-xl font-bold text-[#002855] dark:text-white">{b.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">{b.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Hardware Solutions */}
      <section className="py-24 bg-white dark:bg-gray-900">
        <div className="px-6 mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
            <div className="md:w-2/3">
              <span className="text-[#0072CE] font-bold tracking-widest text-xs uppercase mb-2 block">Hardware</span>
              <h2 className="text-4xl font-extrabold text-[#002855] dark:text-white">Soluciones de Tarjeta Presente</h2>
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {hardwareSolutions.map((h, i) => (
              <motion.div 
                key={i}
                whileHover={{ y: -5 }}
                className="p-6 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl shadow-sm flex flex-col items-center text-center"
              >
                <div className="mb-4 p-3 bg-[#002855]/5 dark:bg-white/5 rounded-xl text-[#002855] dark:text-white">{h.icon}</div>
                <h4 className="font-bold text-[#002855] dark:text-white mb-2">{h.name}</h4>
                <p className="text-xs text-gray-400">{h.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Digital Solutions */}
      <section className="py-24 bg-[#002855] text-white">
        <div className="px-6 mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-[#00A3FF] font-bold tracking-widest text-xs uppercase mb-2 block">Ecommerce</span>
            <h2 className="text-4xl font-extrabold mb-4">Soluciones Digitales</h2>
            <p className="text-blue-100/60 font-medium tracking-tight">Tarjeta No Presente</p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 text-gray-900">
            {digitalSolutions.map((d, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-8 bg-white rounded-3xl"
              >
                <div className="mb-4">{d.icon}</div>
                <h4 className="text-xl font-bold text-[#002855] mb-2">{d.name}</h4>
                <p className="text-sm text-gray-500 leading-relaxed">{d.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Value Added Services */}
      <section className="py-24 bg-[#F4F7F9] dark:bg-gray-800/30">
        <div className="px-6 mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row items-center gap-12 mb-16">
            <div className="md:w-1/2">
              <h2 className="text-4xl font-extrabold text-[#002855] dark:text-white mb-6">Gestión y Valor Agregado</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-8">Administra tu negocio como un profesional con herramientas integradas de conciliación, financiamiento y tecnología API.</p>
              <div className="grid grid-cols-2 gap-4">
                {valueServices.slice(0, 4).map((s, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#0072CE] mt-1 shrink-0" />
                    <div>
                      <h5 className="font-bold text-[#002855] dark:text-white text-sm">{s.name}</h5>
                      <p className="text-[10px] text-gray-400">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="md:w-1/2">
              <img 
                src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80" 
                alt="Equipos de Negocio Net Pay" 
                className="rounded-3xl shadow-2xl shadow-blue-900/10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Registration/Booking Form */}
      <section id="registro" className="py-24 bg-white dark:bg-gray-900 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-[#002855]/5 dark:bg-white/5 -skew-x-12 translate-x-1/2" />
        
        <div className="relative z-10 px-6 mx-auto max-w-7xl lg:flex lg:gap-20">
          <div className="lg:w-1/2 mb-12 lg:mb-0">
            <h2 className="text-4xl font-extrabold text-[#002855] dark:text-white mb-6">Agendar Plática de Negocios</h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 mb-10 leading-relaxed">
              Estamos listos para ayudarte a transformar tus pagos. Déjanos tus datos y elige el horario que mejor te convenga para una sesión de consultoría personalizada.
            </p>

            <div className="space-y-6">
              <div className="flex items-center gap-4 p-5 bg-[#F4F7F9] dark:bg-gray-800 rounded-2xl">
                <div className="p-3 bg-[#002855] dark:bg-[#FF6B00] rounded-xl text-white">
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Atención Directa</p>
                  <p className="text-lg font-bold text-[#002855] dark:text-white">55 3468 0706</p>
                </div>
              </div>

              <div className="flex gap-4">
                <a 
                  href="https://wa.me/525534680706" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex-1 p-5 bg-[#25D366]/10 rounded-2xl flex items-center justify-center gap-3 border border-[#25D366]/20 hover:bg-[#25D366]/20 transition-all group"
                >
                  <MessageCircle className="w-6 h-6 text-[#25D366] group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[#25D366]">WhatsApp</span>
                </a>
                <a 
                  href="https://meet.google.com/new" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex-1 p-5 bg-[#4285F4]/10 rounded-2xl flex items-center justify-center gap-3 border border-[#4285F4]/20 hover:bg-[#4285F4]/20 transition-all group"
                >
                  <Video className="w-6 h-6 text-[#4285F4] group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-[#4285F4]">Google Meet</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:w-1/2">
            <motion.div 
              className="p-8 md:p-12 bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-gray-700"
              initial={{ x: 30, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true }}
            >
              <AnimatePresence mode="wait">
                {!isSubmitted ? (
                  <motion.form 
                    key="form"
                    onSubmit={handleSubmit} 
                    className="space-y-6"
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Nombre Completo</label>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input 
                            required
                            type="text" 
                            className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white"
                            placeholder="Juan Pérez"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Teléfono</label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input 
                            required
                            type="tel" 
                            className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white"
                            placeholder="55 1234 5678"
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Correo Electrónico</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input 
                          required
                          type="email" 
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white"
                          placeholder="tu@email.com"
                          value={formData.email}
                          onChange={(e) => setFormData({...formData, email: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Fecha de la Cita</label>
                        <div className="relative">
                          <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input 
                            required
                            type="date" 
                            className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white [color-scheme:dark]"
                            value={formData.date}
                            onChange={(e) => setFormData({...formData, date: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1">Hora</label>
                        <input 
                          required
                          type="time" 
                          className="w-full px-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white [color-scheme:dark]"
                          value={formData.time}
                          onChange={(e) => setFormData({...formData, time: e.target.value})}
                        />
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={loading}
                      className="w-full py-5 bg-[#FF6B00] text-white font-black text-lg rounded-2xl hover:bg-[#e66000] shadow-xl shadow-orange-200 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                    >
                      {loading ? (
                        <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        "Confirmar Cita"
                      )}
                    </button>
                    <p className="text-center text-xs text-gray-400 font-medium italic">
                      "Tus datos están protegidos con encriptación gubernamental"
                    </p>
                  </motion.form>
                ) : (
                  <motion.div 
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-12 text-center"
                  >
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <h3 className="text-3xl font-bold text-[#002855] mb-4">¡Cita Agendada!</h3>
                    <p className="text-gray-500 mb-8">
                      Hola {formData.name}, hemos recibido tu registro. <br />
                      Un asesor de Net Pay se pondrá en contacto contigo el día {formData.date} a las {formData.time}.
                    </p>
                    <button 
                      onClick={() => setIsSubmitted(false)}
                      className="text-[#FF6B00] font-bold flex items-center gap-2 mx-auto"
                    >
                      Realizar otro registro <ChevronRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  )}

  {/* Footer */}
      <footer className="py-12 bg-[#002855] text-white">
        <div className="px-6 mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-8 border-b border-white/10 pb-12">
            <div className="flex items-center gap-2 text-white">
              <img 
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_xNqO-u_c6_Wc0q8Yf_uU2M9TqC9o2_xUqA&s" 
                alt="NP" 
                className="h-8 w-auto brightness-0 invert rounded-md" 
                onError={(e) => {
                  e.currentTarget.src = "https://avatars.githubusercontent.com/u/10495914?s=200&v=4";
                }} 
              />
              <span className="text-xl font-bold">NETPAY</span>
            </div>
            <div className="flex gap-10 text-sm font-medium text-gray-400">
              <a href="#" className="hover:text-white transition-colors">Términos</a>
              <button 
                onClick={() => setShowAdminLogin(true)}
                className="hover:text-[#FF6B00] transition-colors flex items-center gap-2"
              >
                <Lock className="w-4 h-4" /> Admin
              </button>
            </div>
          </div>
          <p className="text-center text-sm text-gray-500 italic">
            © 2026 Net Pay - Innovación en Ecosistemas de Pago para México.
          </p>
        </div>
      </footer>

      {/* Admin Login Modal */}
      <AnimatePresence>
        {showAdminLogin && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#002855]/90 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] shadow-2xl w-full max-w-md border border-white/20"
            >
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-[#F4F7F9] dark:bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#002855] dark:text-white">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-[#002855] dark:text-white">Acceso Restringido</h3>
                <p className="text-gray-400 text-sm">Ingresa la clave para continuar</p>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Clave de Seguridad</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input 
                      type="password" 
                      autoFocus
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-[#FF6B00] transition-all dark:text-white"
                      placeholder="••••••••"
                      value={adminKey}
                      onChange={(e) => setAdminKey(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowAdminLogin(false)}
                    className="flex-1 py-4 text-gray-500 font-bold hover:text-[#002855] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-[2] py-4 bg-[#002855] text-white font-bold rounded-2xl hover:bg-[#001d3d] transition-all shadow-xl shadow-blue-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      "Entrar"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
