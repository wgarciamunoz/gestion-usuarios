import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Check, 
  X, 
  Lock, 
  FileText, 
  PieChart, 
  Settings, 
  LogOut, 
  ShieldAlert, 
  Terminal, 
  HelpCircle, 
  User, 
  Clock, 
  AlertTriangle,
  FolderCheck,
  Cpu,
  Key,
  Shield,
  Layers,
  Sparkles
} from 'lucide-react';
import { api, decodeJwt } from './services/api';
import type { TnlSolicitud } from './services/api';

function App() {
  // --- Estados de Sesión y Autenticación ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [token, setToken] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [decodedClaims, setDecodedClaims] = useState<any>(null);

  // --- Formulario de Login ---
  const [loginUser, setLoginUser] = useState<string>('admin'); // Precargado por comodidad del dev
  const [loginPass, setLoginPass] = useState<string>('Admin123!');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // --- Estados de Autenticación Federada ---
  const [showMicrosoftMockSelector, setShowMicrosoftMockSelector] = useState<boolean>(false);
  const [mockFedEmail, setMockFedEmail] = useState<string>('julian.alvarez@contactar.com.co');
  const [entraClientId, setEntraClientId] = useState<string>(localStorage.getItem('entra_client_id') || '');
  const [entraTenantId, setEntraTenantId] = useState<string>(localStorage.getItem('entra_tenant_id') || 'common');
  const [rememberAzureConfig, setRememberAzureConfig] = useState<boolean>(true);

  // --- Estados de Autenticación Dinámicos desde GAM ---
  const [isMicrosoftEnabled, setIsMicrosoftEnabled] = useState<boolean>(false);
  const [dynamicMicrosoftClientId, setDynamicMicrosoftClientId] = useState<string>('');
  const [dynamicMicrosoftTenantId, setDynamicMicrosoftTenantId] = useState<string>('common');
  const [showManualAzureConfig, setShowManualAzureConfig] = useState<boolean>(false);

  // --- Pestaña Activa del Dashboard ---
  const [activeTab, setActiveTab] = useState<string>('solicitar');

  // --- Negocio de TNL (Solicitudes) ---
  const [solicitudes, setSolicitudes] = useState<TnlSolicitud[]>([]);
  const [newTipo, setNewTipo] = useState<'Vacaciones' | 'Licencia Médica' | 'Día de Cumpleaños' | 'Permiso Personal'>('Vacaciones');
  const [newDias, setNewDias] = useState<number>(15);
  const [newFechaInicio, setNewFechaInicio] = useState<string>('2026-06-01');

  // --- Panel Debugger de GAM ---
  const [showDebugger, setShowDebugger] = useState<boolean>(true);

  // --- Recuperar Sesión y Configuración Dinámica al Iniciar ---
  useEffect(() => {
    loadActiveAuthConfigs();
    
    if (api.isAuthenticated()) {
      const user = api.getCurrentUser();
      setToken(user.token);
      setUsername(user.username);
      setEmail(user.email);
      setIsAuthenticated(true);
      
      const claims = decodeJwt(user.token);
      if (claims) {
        setDecodedClaims(claims);
        // Manejar claims que vengan en formato array o string único
        const roles = claims.roles || claims.role || [];
        setUserRoles(Array.isArray(roles) ? roles : [roles]);
        setUserPermissions(claims.permissions || []);
      }
      
      setSolicitudes(api.getMockSolicitudes());
    }
  }, []);

  const loadActiveAuthConfigs = async () => {
    try {
      const providers = await api.getActiveAuthenticationTypes();
      const microsoftProvider = providers.find((p: any) => p.type === 'Microsoft');
      if (microsoftProvider) {
        setIsMicrosoftEnabled(true);
        setDynamicMicrosoftClientId(microsoftProvider.clientId || '');
        setDynamicMicrosoftTenantId(microsoftProvider.tenantId || 'common');
        setEntraClientId(microsoftProvider.clientId || '');
        setEntraTenantId(microsoftProvider.tenantId || 'common');
      } else {
        setIsMicrosoftEnabled(false);
        setDynamicMicrosoftClientId('');
        setDynamicMicrosoftTenantId('common');
      }
    } catch (err) {
      console.error("Error al cargar configuraciones dinámicas de autenticación", err);
    }
  };

  // --- Handlers de Autenticación ---
  const handleFederatedLogin = async (emailToUse: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const mockToken = `mock-entra-token-${emailToUse}`;
      const res = await api.loginFederated(mockToken, 'Microsoft');
      setToken(res.token);
      setUsername(res.username);
      setEmail(res.email);
      setIsAuthenticated(true);
      
      const claims = decodeJwt(res.token);
      if (claims) {
        setDecodedClaims(claims);
        const roles = claims.roles || claims.role || [];
        setUserRoles(Array.isArray(roles) ? roles : [roles]);
        setUserPermissions(claims.permissions || []);
      }
      
      setSolicitudes(api.getMockSolicitudes());
      triggerToast("¡Autenticado con Microsoft Entra ID - Token exchange del GAM completado!", "success");
    } catch (err: any) {
      triggerToast(err.message || "Error al autenticar federación en el GAM.", "error");
    } finally {
      setLoading(false);
      setShowMicrosoftMockSelector(false);
    }
  };

  const handleRealFederatedLogin = async () => {
    if (!entraClientId.trim()) {
      triggerToast("El ID de Cliente (Client ID) de Azure es obligatorio.", "error");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const { PublicClientApplication } = await import('@azure/msal-browser');
      const msalConfig = {
        auth: {
          clientId: entraClientId.trim(),
          authority: `https://login.microsoftonline.com/${entraTenantId.trim() || 'common'}`,
          redirectUri: window.location.origin,
        },
        cache: {
          cacheLocation: 'sessionStorage',
          storeAuthStateInCookie: false,
        }
      };

      const msalInstance = new PublicClientApplication(msalConfig);
      await msalInstance.initialize();

      const loginResponse = await msalInstance.loginPopup({
        scopes: ['openid', 'profile', 'email']
      });

      if (rememberAzureConfig) {
        localStorage.setItem('entra_client_id', entraClientId.trim());
        localStorage.setItem('entra_tenant_id', entraTenantId.trim());
      } else {
        localStorage.removeItem('entra_client_id');
        localStorage.removeItem('entra_tenant_id');
      }

      // Exchange Microsoft token for GAM JWT
      const res = await api.loginFederated(loginResponse.idToken, 'Microsoft');
      
      setToken(res.token);
      setUsername(res.username);
      setEmail(res.email);
      setIsAuthenticated(true);
      
      const claims = decodeJwt(res.token);
      if (claims) {
        setDecodedClaims(claims);
        const roles = claims.roles || claims.role || [];
        setUserRoles(Array.isArray(roles) ? roles : [roles]);
        setUserPermissions(claims.permissions || []);
      }
      
      setSolicitudes(api.getMockSolicitudes());
      triggerToast("¡Sesión iniciada con éxito via Microsoft Entra ID!", "success");
    } catch (err: any) {
      triggerToast(err.message || "Error al autenticar con Microsoft Entra ID.", "error");
    } finally {
      setLoading(false);
      setShowMicrosoftMockSelector(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.login(loginUser, loginPass);
      setToken(res.token);
      setUsername(res.username);
      setEmail(res.email);
      setIsAuthenticated(true);
      
      const claims = decodeJwt(res.token);
      if (claims) {
        setDecodedClaims(claims);
        const roles = claims.roles || claims.role || [];
        setUserRoles(Array.isArray(roles) ? roles : [roles]);
        setUserPermissions(claims.permissions || []);
      }
      
      setSolicitudes(api.getMockSolicitudes());
      triggerToast("¡Sesión iniciada con éxito via GAM!", "success");
    } catch (err: any) {
      triggerToast(err.message || "Credenciales inválidas en el motor GAM.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setIsAuthenticated(false);
    setToken('');
    setUsername('');
    setEmail('');
    setUserRoles([]);
    setUserPermissions([]);
    setDecodedClaims(null);
    setActiveTab('solicitar');
    triggerToast("Sesión finalizada correctamente.", "success");
  };

  // --- Sistema de Toasts Auxiliares ---
  const triggerToast = (msg: string, type: 'success' | 'error') => {
    if (type === 'error') {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 5000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  // --- Handlers de Solicitudes TNL ---
  const handleCreateSolicitud = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('tnl.solicitud.crear')) {
      triggerToast("No contás con el permiso requerido para crear ausencias.", "error");
      return;
    }

    const newSol: TnlSolicitud = {
      id: solicitudes.length > 0 ? Math.max(...solicitudes.map(s => s.id)) + 1 : 1,
      colaboradorName: username,
      tipo: newTipo,
      dias: newDias,
      fechaInicio: newFechaInicio,
      estado: 'Pendiente'
    };

    const updated = [newSol, ...solicitudes];
    setSolicitudes(updated);
    api.saveMockSolicitudes(updated);
    triggerToast("Solicitud de ausencia registrada y en revisión.", "success");
    
    // Resetear formulario
    setNewDias(15);
    setNewFechaInicio('2026-06-01');
  };

  const handleApprove = (id: number) => {
    if (!hasPermission('tnl.solicitud.aprobar')) {
      triggerToast("Acceso denegado: Se requiere permiso de aprobación.", "error");
      return;
    }
    const updated = solicitudes.map(s => s.id === id ? { ...s, estado: 'Aprobado' as const } : s);
    setSolicitudes(updated);
    api.saveMockSolicitudes(updated);
    triggerToast("La solicitud ha sido aprobada con éxito.", "success");
  };

  const handleReject = (id: number) => {
    if (!hasPermission('tnl.solicitud.aprobar')) {
      triggerToast("Acceso denegado: Se requiere permiso de aprobación.", "error");
      return;
    }
    const updated = solicitudes.map(s => s.id === id ? { ...s, estado: 'Rechazado' as const } : s);
    setSolicitudes(updated);
    api.saveMockSolicitudes(updated);
    triggerToast("La solicitud ha sido rechazada.", "error");
  };

  // --- Helper de Resolución de Permisos en vivo ---
  const hasPermission = (perm: string): boolean => {
    // Regla GAM: Bypass absoluto para rol Administrator o admin
    if (userRoles.includes('Administrator') || userRoles.includes('admin')) {
      return true;
    }
    return userPermissions.includes(perm);
  };

  // --- Renderización del Candado de Seguridad Holográfico ---
  const renderLockedState = (requiredPerm: string, moduleTitle: string) => {
    return (
      <div 
        className="glass-panel animate-fade-in" 
        style={{ 
          border: '1px dashed rgba(255, 46, 99, 0.4)', 
          background: 'rgba(255, 46, 99, 0.02)',
          borderRadius: '24px',
          padding: '60px 40px',
          textAlign: 'center',
          boxShadow: '0 8px 32px 0 rgba(255, 46, 99, 0.05)',
          marginTop: '20px'
        }}
      >
        <div style={{ position: 'relative', display: 'inline-flex', marginBottom: '24px' }}>
          {/* Círculo de pulso holográfico */}
          <div 
            style={{ 
              position: 'absolute', 
              top: '50%', 
              left: '50%', 
              transform: 'translate(-50%, -50%)',
              width: '90px', 
              height: '90px', 
              borderRadius: '50%', 
              background: 'rgba(255, 46, 99, 0.1)',
              boxShadow: '0 0 40px rgba(255, 46, 99, 0.3)',
              animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite'
            }}
          />
          <div 
            style={{ 
              background: 'rgba(255, 46, 99, 0.15)', 
              border: '1px solid rgba(255, 46, 99, 0.3)', 
              padding: '20px', 
              borderRadius: '50%', 
              display: 'inline-flex',
              zIndex: 2
            }}
          >
            <Lock size={40} style={{ color: 'var(--accent-crimson)', filter: 'drop-shadow(0 0 10px #ff2e63)' }} />
          </div>
        </div>

        <h2 style={{ fontSize: '24px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginBottom: '12px' }}>
          MÓDULO PROTEGIDO POR EL GAM
        </h2>
        <p className="text-secondary" style={{ maxWidth: '520px', fontSize: '14px', margin: '0 auto 24px', lineHeight: '1.6' }}>
          Tu firma de credenciales actual (token JWT) no posee el permiso organizacional necesario para acceder a la funcionalidad de <strong>{moduleTitle}</strong>.
        </p>

        <div 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '8px',
            background: 'rgba(255, 46, 99, 0.08)', 
            border: '1px solid rgba(255, 46, 99, 0.2)',
            padding: '8px 16px',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#fca5a5'
          }}
        >
          <ShieldAlert size={14} />
          Falta Claim: {requiredPerm}
        </div>

        <div 
          style={{ 
            marginTop: '36px', 
            padding: '16px', 
            background: 'rgba(255,255,255,0.02)', 
            border: '1px solid var(--border-light)', 
            borderRadius: '12px',
            maxWidth: '600px',
            margin: '36px auto 0',
            textAlign: 'left',
            fontSize: '12.5px',
            color: 'var(--text-secondary)'
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px', color: 'var(--accent-mint)', fontWeight: 600 }}>
            <Sparkles size={14} />
            <span>¿Cómo resolver esto como Administrador?</span>
          </div>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>Ingresá a la Consola Administrativa (Backoffice GAM) en el puerto <strong>3000</strong>.</li>
            <li>Buscá el rol asignado a tu usuario o creale un <strong>Override Directo (Anulación)</strong>.</li>
            <li>Asignale el permiso <code style={{ color: 'var(--accent-mint)', fontFamily: 'monospace' }}>{requiredPerm}</code> con tipo <strong>ALLOW</strong>.</li>
            <li>Cerrá la sesión acá en el Portal TNL y volvé a ingresar para inyectar tus nuevas credenciales autorizadas en caliente.</li>
          </ol>
        </div>
      </div>
    );
  };

  // --- PÁGINA 1: Login Holográfico (Sin Sesión) ---
  if (!isAuthenticated) {
    return (
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '100vh', 
          padding: '20px',
          backgroundImage: 'radial-gradient(circle at 50% 30%, #032b1e 0%, #020806 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Decoraciones mesh de fondo */}
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '40%', height: '40%', background: 'rgba(16, 185, 129, 0.03)', borderRadius: '50%', filter: 'blur(80px)', pointerEvents: 'none' }}></div>
        <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '45%', height: '45%', background: 'rgba(5, 150, 105, 0.02)', borderRadius: '50%', filter: 'blur(100px)', pointerEvents: 'none' }}></div>

        <div 
          className="glass-panel pulse-glow-mint" 
          style={{ 
            maxWidth: '460px', 
            width: '100%', 
            padding: '40px 30px',
            borderRadius: '24px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5), 0 0 40px rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.15)',
            animation: 'fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            zIndex: 10
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div 
              style={{ 
                display: 'inline-flex', 
                padding: '16px', 
                borderRadius: '20px', 
                background: 'rgba(16, 185, 129, 0.05)', 
                border: '1px solid rgba(16, 185, 129, 0.25)',
                boxShadow: '0 0 20px rgba(16, 185, 129, 0.1)',
                marginBottom: '16px'
              }}
            >
              <Calendar size={36} style={{ color: 'var(--accent-mint)', filter: 'drop-shadow(0 0 8px #10b981)' }} />
            </div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.5px' }}>
              TNL Portal
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: 500 }}>
              Portal Satélite · Tiempos No Laborados
            </p>
          </div>

          {errorMsg && (
            <div style={{ background: 'rgba(255, 46, 99, 0.06)', border: '1px solid rgba(255, 46, 99, 0.2)', padding: '12px 16px', borderRadius: '10px', color: '#fda4af', fontSize: '13px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={16} style={{ color: 'var(--accent-crimson)', flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px 16px', borderRadius: '10px', color: '#a7f3d0', fontSize: '13px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Check size={16} style={{ color: 'var(--accent-mint)', flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Repositorio de Identidad (Tenant)</label>
              <div style={{ position: 'relative' }}>
                <select className="form-input" disabled style={{ opacity: 0.8, background: 'rgba(0,0,0,0.5)', paddingLeft: '40px' }}>
                  <option value="1">Banco Contactar (Repositorio Central)</option>
                </select>
                <Layers size={14} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Usuario o Email</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Ej: admin o admin@contactar.com.co"
                  value={loginUser}
                  onChange={e => setLoginUser(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                  required
                />
                <User size={14} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-mint)' }} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '30px' }}>
              <label className="form-label">Contraseña</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="••••••••••••"
                  value={loginPass}
                  onChange={e => setLoginPass(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                  required
                />
                <Key size={14} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-mint)' }} />
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '14px', fontSize: '15px', display: 'flex', gap: '10px' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="animate-spin-hover" style={{ width: '16px', height: '16px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Validando en GAM...
                </>
              ) : (
                <>
                  <Cpu size={16} />
                  Ingresar al Portal TNL
                </>
              )}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', margin: '22px 0 16px', color: 'var(--text-secondary)' }}>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
            <span style={{ padding: '0 12px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>O ingresá con</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
          </div>

          {!showMicrosoftMockSelector ? (
            <button 
              type="button" 
              onClick={() => setShowMicrosoftMockSelector(true)}
              className="btn btn-secondary" 
              style={{ 
                width: '100%', 
                padding: '12px', 
                fontSize: '13.5px', 
                display: 'flex', 
                gap: '10px', 
                justifyContent: 'center', 
                alignItems: 'center',
                background: 'rgba(56, 125, 255, 0.04)',
                borderColor: 'rgba(56, 125, 255, 0.25)',
                color: '#589bfb',
                borderRadius: '10px'
              }}
            >
              <svg width="15" height="15" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '2px' }}>
                <path d="M0 0H11V11H0V0Z" fill="#F25022"/>
                <path d="M12 0H23V11H12V0Z" fill="#7FBA00"/>
                <path d="M0 12H11V23H0V12Z" fill="#00A4EF"/>
                <path d="M12 12H23V23H12V12Z" fill="#FFB900"/>
              </svg>
              Iniciar sesión con Microsoft Entra ID
            </button>
          ) : (
            <div className="glass-panel animate-fade-in" style={{ padding: '20px', borderRadius: '16px', border: '1px solid rgba(56, 125, 255, 0.25)', background: 'rgba(56, 125, 255, 0.01)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <span style={{ display: 'block', fontSize: '12px', color: '#82b5ff', fontWeight: 700, textAlign: 'center', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                Conectar a Microsoft Entra ID (OIDC)
              </span>

              {isMicrosoftEnabled ? (
                <div style={{ background: 'rgba(16, 185, 129, 0.04)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px', borderRadius: '10px' }} className="animate-fade-in">
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--accent-mint)', fontWeight: 800, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    ⚡ Configuración Dinámica Resuelta
                  </span>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block', lineHeight: '1.4' }}>
                    El servidor GAM proveyó el Client ID: <code style={{ color: 'var(--text-primary)' }}>{dynamicMicrosoftClientId.substring(0, 8)}...</code> de forma segura y automatizada.
                  </span>
                  <button 
                    type="button"
                    onClick={() => setShowManualAzureConfig(!showManualAzureConfig)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-mint)', cursor: 'pointer', padding: 0, fontSize: '11px', fontWeight: 600, marginTop: '8px', display: 'block', textDecoration: 'underline' }}
                  >
                    {showManualAzureConfig ? 'Ocultar detalles' : 'Ver / Sobrescribir llaves en caliente'}
                  </button>
                </div>
              ) : (
                <div style={{ background: 'rgba(255, 13, 87, 0.04)', border: '1px solid rgba(255, 13, 87, 0.2)', padding: '12px', borderRadius: '10px' }}>
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--accent-crimson)', fontWeight: 800, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    ⚠️ Proveedor Inactivo en Backoffice
                  </span>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block', lineHeight: '1.4' }}>
                    No hay un proveedor Microsoft habilitado en la DB de GAM. Registralo en el Backoffice (puerto 3000) o ingresá tus llaves manualmente abajo.
                  </span>
                </div>
              )}

              {/* Inputs para configurar el ClientID y TenantID reales de su Azure App Registration */}
              {(!isMicrosoftEnabled || showManualAzureConfig) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} className="animate-fade-in">
                  <div>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Application (client) ID de Azure</label>
                    <input 
                      type="text" 
                      placeholder="Ej: 3f8a4c17-xxxx-xxxx-xxxx-xxxxxxxxxxxx" 
                      className="form-input"
                      value={entraClientId}
                      onChange={e => setEntraClientId(e.target.value)}
                      style={{ padding: '8px 12px', fontSize: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', width: '100%' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Directory (tenant) ID (O 'common')</label>
                    <input 
                      type="text" 
                      placeholder="Ej: common o tenant-guid" 
                      className="form-input"
                      value={entraTenantId}
                      onChange={e => setEntraTenantId(e.target.value)}
                      style={{ padding: '8px 12px', fontSize: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', width: '100%' }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '4px 0 2px' }}>
                    <input 
                      type="checkbox" 
                      id="rememberAzure"
                      checked={rememberAzureConfig}
                      onChange={e => setRememberAzureConfig(e.target.checked)}
                      style={{ accentColor: '#387dff', cursor: 'pointer' }}
                    />
                    <label htmlFor="rememberAzure" style={{ fontSize: '11px', color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}>
                      Recordar configuración en este navegador
                    </label>
                  </div>
                </div>
              )}

              {/* Botón de Autenticación Real */}
              <button 
                type="button" 
                onClick={handleRealFederatedLogin}
                className="btn btn-primary" 
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  fontSize: '13.5px', 
                  display: 'flex', 
                  gap: '10px', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  background: '#2f54eb',
                  borderColor: '#1d39c4',
                  borderRadius: '10px',
                  boxShadow: '0 0 15px rgba(47, 84, 235, 0.2)'
                }}
              >
                <svg width="15" height="15" viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '2px' }}>
                  <path d="M0 0H11V11H0V0Z" fill="#F25022"/>
                  <path d="M12 0H23V11H12V0Z" fill="#7FBA00"/>
                  <path d="M0 12H11V23H0V12Z" fill="#00A4EF"/>
                  <path d="M12 12H23V23H12V12Z" fill="#FFB900"/>
                </svg>
                Abrir Ventana Microsoft
              </button>

              <div style={{ display: 'flex', alignItems: 'center', margin: '6px 0', color: 'var(--text-secondary)' }}>
                <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
                <span style={{ padding: '0 10px', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>O usar simulador offline</span>
                <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
              </div>

              {/* Simulador Offline (Para pruebas rápidas sin Azure configurado) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button 
                  type="button"
                  onClick={() => handleFederatedLogin('julian.alvarez@contactar.com.co')}
                  style={{ width: '100%', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '11.5px', textAlign: 'left', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
                >
                  💼 Julian Alvarez · <span style={{ color: 'var(--accent-mint)', fontWeight: 600 }}>Colaborador TNL</span>
                </button>
                
                <button 
                  type="button"
                  onClick={() => handleFederatedLogin('enzo.fernandez@contactar.com.co')}
                  style={{ width: '100%', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '11.5px', textAlign: 'left', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
                >
                  🛡️ Enzo Fernandez · <span style={{ color: 'var(--accent-mint)', fontWeight: 600 }}>Jefe de Área (Aprobador)</span>
                </button>

                <button 
                  type="button"
                  onClick={() => handleFederatedLogin('admin@contactar.com.co')}
                  style={{ width: '100%', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '11.5px', textAlign: 'left', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
                >
                  ⚡ Admin Corporativo · <span style={{ color: 'var(--accent-mint)', fontWeight: 600 }}>Administrador GAM</span>
                </button>

                <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                  <input 
                    type="email" 
                    placeholder="Otro email corporativo..." 
                    className="form-input"
                    value={mockFedEmail}
                    onChange={e => setMockFedEmail(e.target.value)}
                    style={{ flex: 1, padding: '6px 10px', fontSize: '11px', borderRadius: '6px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-light)', color: 'var(--text-primary)' }}
                  />
                  <button 
                    type="button"
                    onClick={() => handleFederatedLogin(mockFedEmail)}
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px' }}
                  >
                    Entrar
                  </button>
                </div>
                
                <button 
                  type="button"
                  onClick={() => setShowMicrosoftMockSelector(false)}
                  style={{ width: '100%', padding: '6px 0 0', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '11px', cursor: 'pointer', textAlign: 'center', fontWeight: 600 }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div style={{ marginTop: '28px', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '20px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
            <span>Federación de Seguridad mediante Criptografía JWT</span>
          </div>
        </div>
      </div>
    );
  }

  // --- PÁGINA 2: Dashboard Principal ---
  return (
    <div className="app-container" style={{ background: '#020806' }}>
      
      {/* Sidebar de Navegación Lateral */}
      <aside 
        style={{ 
          width: '300px', 
          background: 'rgba(5, 13, 10, 0.95)', 
          borderRight: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'sticky',
          top: 0,
          zIndex: 40
        }}
      >
        {/* Encabezado Logo */}
        <div style={{ padding: '30px 24px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'inline-flex', padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.15)' }}>
            <Calendar size={20} style={{ color: 'var(--accent-mint)' }} />
          </div>
          <div>
            <span style={{ fontSize: '16px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', display: 'block', letterSpacing: '-0.3px' }}>TNL Client</span>
            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Ausencias & Novedades</span>
          </div>
        </div>

        {/* Links de Módulos con Candados GAM */}
        <nav style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          <button 
            onClick={() => setActiveTab('solicitar')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === 'solicitar' ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
              color: activeTab === 'solicitar' ? 'var(--accent-mint)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'solicitar' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Clock size={16} />
            <span style={{ flex: 1 }}>Solicitar Licencia</span>
            {!hasPermission('tnl.solicitud.crear') && (
              <Lock size={12} style={{ color: 'var(--accent-crimson)', filter: 'drop-shadow(0 0 3px #ff2e63)' }} />
            )}
          </button>

          <button 
            onClick={() => setActiveTab('aprobaciones')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === 'aprobaciones' ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
              color: activeTab === 'aprobaciones' ? 'var(--accent-mint)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'aprobaciones' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <FolderCheck size={16} />
            <span style={{ flex: 1 }}>Bandeja Aprobaciones</span>
            {!hasPermission('tnl.solicitud.aprobar') && (
              <Lock size={12} style={{ color: 'var(--accent-crimson)', filter: 'drop-shadow(0 0 3px #ff2e63)' }} />
            )}
          </button>

          <button 
            onClick={() => setActiveTab('reportes')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === 'reportes' ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
              color: activeTab === 'reportes' ? 'var(--accent-mint)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'reportes' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <PieChart size={16} />
            <span style={{ flex: 1 }}>Reportes Consolidación</span>
            {!hasPermission('tnl.reportes.ver') && (
              <Lock size={12} style={{ color: 'var(--accent-crimson)', filter: 'drop-shadow(0 0 3px #ff2e63)' }} />
            )}
          </button>

          <button 
            onClick={() => setActiveTab('config')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === 'config' ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
              color: activeTab === 'config' ? 'var(--accent-mint)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'config' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Settings size={16} />
            <span style={{ flex: 1 }}>Configuraciones App</span>
            {!hasPermission('tnl.config.administrar') && (
              <Lock size={12} style={{ color: 'var(--accent-crimson)', filter: 'drop-shadow(0 0 3px #ff2e63)' }} />
            )}
          </button>
        </nav>

        {/* Tarjeta de Sesión del Usuario */}
        <div style={{ padding: '24px', borderTop: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} style={{ color: 'var(--accent-mint)' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', letterSpacing: '0.5px' }}>CREDENT DE GAM</span>
              <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--accent-mint)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={email}>
                {username}
              </span>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="btn btn-secondary"
            style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', display: 'flex', gap: '6px' }}
          >
            <LogOut size={12} />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Contenido Principal */}
      <main className="main-content" style={{ display: 'flex', flexDirection: 'row', minHeight: '100vh', flex: 1 }}>
        
        {/* Panel Central */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Header Superior */}
          <header 
            style={{ 
              height: '80px', 
              background: 'rgba(4, 10, 8, 0.8)', 
              backdropFilter: 'blur(10px)',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 40px',
              position: 'sticky',
              top: 0,
              zIndex: 30
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981', display: 'inline-block' }}></span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Cliente Autenticado: <strong>TNL Client (Repo: Banco Contactar)</strong></span>
            </div>

            <button 
              onClick={() => setShowDebugger(!showDebugger)}
              className="btn btn-secondary"
              style={{ padding: '8px 16px', fontSize: '12px', display: 'flex', gap: '8px', borderRadius: '8px' }}
            >
              <Terminal size={14} style={{ color: showDebugger ? 'var(--accent-mint)' : 'var(--text-secondary)' }} />
              {showDebugger ? "Cerrar Panel GAM" : "Monitorear GAM"}
            </button>
          </header>

          {/* Alertas Flotantes / Toasts */}
          {errorMsg && (
            <div style={{ margin: '20px 40px 0', background: 'rgba(255, 46, 99, 0.05)', border: '1px solid rgba(255, 46, 99, 0.2)', padding: '12px 16px', borderRadius: '10px', color: '#fda4af', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '8px' }} className="animate-fade-in">
              <ShieldAlert size={16} style={{ color: 'var(--accent-crimson)', flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{ margin: '20px 40px 0', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px 16px', borderRadius: '10px', color: '#a7f3d0', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '8px' }} className="animate-fade-in">
              <Check size={16} style={{ color: 'var(--accent-mint)', flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Contenido Dinámico de Pestañas */}
          <div className="page-container" style={{ padding: '40px', flex: 1 }}>
            
            {/* PESTAÑA A: SOLICITAR NOVEDADES */}
            {activeTab === 'solicitar' && (
              <div className="animate-fade-in">
                <div style={{ marginBottom: '30px' }}>
                  <h1 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Solicitud de Licencias</h1>
                  <p className="text-secondary" style={{ fontSize: '14.5px' }}>Registrá tus novedades o vacaciones. El flujo jerárquico del GAM resolverá la aprobación de tus jefes directos.</p>
                </div>

                {!hasPermission('tnl.solicitud.crear') ? (
                  renderLockedState('tnl.solicitud.crear', 'Solicitar Licencia')
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
                    {/* Formulario */}
                    <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Clock size={18} style={{ color: 'var(--accent-mint)' }} />
                        Registrar Novedad
                      </h2>
                      <form onSubmit={handleCreateSolicitud}>
                        <div className="form-group">
                          <label className="form-label">Tipo de Licencia</label>
                          <select 
                            className="form-input" 
                            value={newTipo} 
                            onChange={e => setNewTipo(e.target.value as any)}
                          >
                            <option value="Vacaciones">Vacaciones Anuales</option>
                            <option value="Licencia Médica">Licencia Médica Certificada</option>
                            <option value="Día de Cumpleaños">Beneficio Día Cumpleaños</option>
                            <option value="Permiso Personal">Permiso Personal (Corto)</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Días Solicitados</label>
                          <input 
                            type="number" 
                            className="form-input" 
                            min="1" 
                            max="30" 
                            value={newDias} 
                            onChange={e => setNewDias(Number(e.target.value))}
                            required 
                          />
                        </div>

                        <div className="form-group" style={{ marginBottom: '28px' }}>
                          <label className="form-label">Fecha de Inicio</label>
                          <input 
                            type="date" 
                            className="form-input" 
                            value={newFechaInicio} 
                            onChange={e => setNewFechaInicio(e.target.value)}
                            required 
                          />
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
                          <Sparkles size={14} />
                          Enviar Solicitud
                        </button>
                      </form>
                    </div>

                    {/* Lista local de ausencias del usuario */}
                    <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>Tus Solicitudes Registradas</h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {solicitudes.filter(s => s.colaboradorName === username).length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', border: '1px dashed var(--border-light)', borderRadius: '12px' }}>
                            No tenés ninguna novedad creada en el sistema. ¡Usá el formulario para crear una!
                          </div>
                        ) : (
                          solicitudes.filter(s => s.colaboradorName === username).map(sol => (
                            <div 
                              key={sol.id} 
                              style={{ 
                                padding: '16px', 
                                borderRadius: '12px', 
                                background: 'rgba(255,255,255,0.01)', 
                                border: '1px solid var(--border-light)', 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'center' 
                              }}
                            >
                              <div>
                                <span style={{ display: 'block', fontWeight: 700, fontSize: '14.5px', color: 'var(--text-primary)' }}>{sol.tipo}</span>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                  Inicio: <strong>{sol.fechaInicio}</strong> · Duración: <strong>{sol.dias} {sol.dias === 1 ? 'día' : 'días'}</strong>
                                </span>
                              </div>
                              <span className={`badge ${sol.estado === 'Aprobado' ? 'badge-success' : sol.estado === 'Rechazado' ? 'badge-danger' : 'badge-warning'}`}>
                                {sol.estado}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA B: BANDEJA DE APROBACIONES */}
            {activeTab === 'aprobaciones' && (
              <div className="animate-fade-in">
                <div style={{ marginBottom: '30px' }}>
                  <h1 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Bandeja de Aprobaciones</h1>
                  <p className="text-secondary" style={{ fontSize: '14.5px' }}>Evaluación y validación de ausencias solicitadas por colaboradores de la sucursal.</p>
                </div>

                {!hasPermission('tnl.solicitud.aprobar') ? (
                  renderLockedState('tnl.solicitud.aprobar', 'Bandeja de Aprobaciones')
                ) : (
                  <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>Pendientes de Revisión Jerárquica</h2>
                    {solicitudes.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
                        No hay solicitudes pendientes en la base de datos de ausencias.
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Colaborador</th>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Ausencia</th>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Días</th>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Inicio</th>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Estado</th>
                              <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', textAlign: 'right' }}>Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {solicitudes.map(sol => (
                              <tr key={sol.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.015)' }}>
                                <td style={{ padding: '16px', fontSize: '14.5px', fontWeight: 700 }}>{sol.colaboradorName}</td>
                                <td style={{ padding: '16px', fontSize: '14.5px', color: 'var(--accent-mint)', fontWeight: 500 }}>{sol.tipo}</td>
                                <td style={{ padding: '16px', fontSize: '14.5px' }}>{sol.dias}</td>
                                <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>{sol.fechaInicio}</td>
                                <td style={{ padding: '16px' }}>
                                  <span className={`badge ${sol.estado === 'Aprobado' ? 'badge-success' : sol.estado === 'Rechazado' ? 'badge-danger' : 'badge-warning'}`}>
                                    {sol.estado}
                                  </span>
                                </td>
                                <td style={{ padding: '16px', textAlign: 'right' }}>
                                  {sol.estado === 'Pendiente' ? (
                                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                                      <button 
                                        onClick={() => handleApprove(sol.id)}
                                        className="btn btn-secondary" 
                                        style={{ padding: '6px 12px', fontSize: '11px', borderColor: 'var(--accent-mint)', color: 'var(--accent-mint)', borderRadius: '6px' }}
                                      >
                                        Aprobar
                                      </button>
                                      <button 
                                        onClick={() => handleReject(sol.id)}
                                        className="btn btn-secondary" 
                                        style={{ padding: '6px 12px', fontSize: '11px', borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)', borderRadius: '6px' }}
                                      >
                                        Rechazar
                                      </button>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Cerrado</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA C: REPORTES */}
            {activeTab === 'reportes' && (
              <div className="animate-fade-in">
                <div style={{ marginBottom: '30px' }}>
                  <h1 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Reportes Estadísticos</h1>
                  <p className="text-secondary" style={{ fontSize: '14.5px' }}>Control analítico consolidado de novedades y ausentismos en la sucursal de Banco Contactar.</p>
                </div>

                {!hasPermission('tnl.reportes.ver') ? (
                  renderLockedState('tnl.reportes.ver', 'Reportes Consolidación')
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>AUSENCIAS ACTIVAS</span>
                        <span style={{ fontSize: '42px', fontWeight: 800, color: 'var(--text-primary)', display: 'block', marginTop: '6px' }}>8 Colab.</span>
                      </div>
                      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>NOVEDADES EVALUADAS</span>
                        <span style={{ fontSize: '42px', fontWeight: 800, color: 'var(--accent-mint)', display: 'block', marginTop: '6px' }}>
                          {solicitudes.filter(s => s.estado !== 'Pendiente').length} Casos
                        </span>
                      </div>
                      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>TASA APROBACIÓN SUCURSAL</span>
                        <span style={{ fontSize: '42px', fontWeight: 800, color: 'var(--text-primary)', display: 'block', marginTop: '6px' }}>91.5%</span>
                      </div>
                    </div>

                    <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Evolución Mensual Ausentismo</h2>
                      <div style={{ height: '140px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-light)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '60px' }}>
                          <div style={{ width: '20px', height: '60px', background: 'var(--accent-emerald)', borderRadius: '4px 4px 0 0' }}></div>
                          <span style={{ fontSize: '11px', marginTop: '8px', color: 'var(--text-secondary)' }}>Ene</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '60px' }}>
                          <div style={{ width: '20px', height: '40px', background: 'var(--accent-emerald)', borderRadius: '4px 4px 0 0' }}></div>
                          <span style={{ fontSize: '11px', marginTop: '8px', color: 'var(--text-secondary)' }}>Feb</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '60px' }}>
                          <div style={{ width: '20px', height: '90px', background: 'var(--accent-mint)', borderRadius: '4px 4px 0 0', boxShadow: '0 0 10px rgba(16, 185, 129, 0.2)' }}></div>
                          <span style={{ fontSize: '11px', marginTop: '8px', color: 'var(--text-secondary)' }}>Mar</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '60px' }}>
                          <div style={{ width: '20px', height: '75px', background: 'var(--accent-emerald)', borderRadius: '4px 4px 0 0' }}></div>
                          <span style={{ fontSize: '11px', marginTop: '8px', color: 'var(--text-secondary)' }}>Abr</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '60px' }}>
                          <div style={{ width: '20px', height: '110px', background: 'var(--accent-mint)', borderRadius: '4px 4px 0 0', boxShadow: '0 0 10px rgba(16, 185, 129, 0.2)' }}></div>
                          <span style={{ fontSize: '11px', marginTop: '8px', color: 'var(--text-secondary)' }}>May</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA D: CONFIGURACIONES */}
            {activeTab === 'config' && (
              <div className="animate-fade-in">
                <div style={{ marginBottom: '30px' }}>
                  <h1 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px', letterSpacing: '-0.5px' }}>Configuración TNL</h1>
                  <p className="text-secondary" style={{ fontSize: '14.5px' }}>Definición y parametrización de políticas corporativas sobre licencias y ausencias.</p>
                </div>

                {!hasPermission('tnl.config.administrar') ? (
                  renderLockedState('tnl.config.administrar', 'Configuraciones App')
                ) : (
                  <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px', maxWidth: '700px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>Políticas de Tiempos Limitados</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '14.5px' }}>Días de vacaciones estándar por ciclo:</span>
                        <strong style={{ color: 'var(--text-primary)' }}>15 Días Hábiles</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '14.5px' }}>Anticipación mínima obligatoria:</span>
                        <strong style={{ color: 'var(--text-primary)' }}>5 Días Laborales</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '14.5px' }}>Validación médica obligatoria (PDF):</span>
                        <span className="badge badge-success">Activo</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '14.5px' }}>Integración en vivo con Motor GAM Central:</span>
                        <span className="badge badge-success" style={{ background: 'rgba(16, 185, 129, 0.1)', borderColor: '#10b981' }}>Estable</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* HUD Lateral del Debugger de GAM (colapsable) */}
        {showDebugger && (
          <aside 
            className="debugger-console" 
            style={{ 
              width: '360px', 
              background: '#040b08', 
              borderLeft: '1px solid var(--border-light)',
              padding: '30px 24px',
              height: '100vh',
              position: 'sticky',
              top: 0,
              overflowY: 'auto',
              zIndex: 35
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Cpu size={16} style={{ color: 'var(--accent-mint)' }} />
              <h2 className="debugger-title" style={{ margin: 0, fontSize: '12px' }}>GAM Security Shield</h2>
            </div>
            <p className="text-secondary" style={{ fontSize: '12px', marginBottom: '20px', lineHeight: '1.4' }}>
              Resolución en caliente y descifrado de tokens criptográficos JWT del motor.
            </p>

            <h3 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.8px', marginBottom: '8px', fontWeight: 700 }}>
              JWT Token Firmado (Claims Decodificados)
            </h3>
            <div className="json-block" style={{ height: '220px', maxHeight: 'none', background: 'black', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
              {decodedClaims ? JSON.stringify(decodedClaims, null, 2) : "Sin firma activa en localStorage."}
            </div>

            <h3 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.8px', marginBottom: '8px', fontWeight: 700 }}>
              Roles en Caliente
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '20px' }}>
              {userRoles.length === 0 ? (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>Ningún rol detectado</span>
              ) : (
                userRoles.map((r, i) => (
                  <span 
                    key={i} 
                    style={{ 
                      padding: '4px 10px', 
                      borderRadius: '6px', 
                      background: 'rgba(16, 185, 129, 0.08)', 
                      border: '1px solid rgba(16, 185, 129, 0.25)', 
                      fontSize: '10.5px', 
                      fontFamily: 'monospace',
                      fontWeight: 600, 
                      color: 'var(--accent-mint)' 
                    }}
                  >
                    🛡️ {r}
                  </span>
                ))
              )}
            </div>

            <h3 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.8px', marginBottom: '8px', fontWeight: 700 }}>
              Permisos Inyectados en el JWT
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '24px' }}>
              {userPermissions.length === 0 ? (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Sin permisos para el satélite TNL en este token.
                </span>
              ) : (
                userPermissions.map((p, i) => (
                  <span 
                    key={i} 
                    style={{ 
                      padding: '6px 10px', 
                      borderRadius: '6px', 
                      background: 'rgba(255,255,255,0.015)', 
                      border: '1px solid var(--border-light)', 
                      fontSize: '11px', 
                      fontFamily: 'monospace',
                      color: 'var(--text-primary)'
                    }}
                  >
                    🔑 {p}
                  </span>
                ))
              )}
            </div>

            {/* Panel Didáctico Informativo */}
            <div style={{ background: 'rgba(245, 158, 11, 0.03)', border: '1px solid rgba(245, 158, 11, 0.15)', padding: '14px', borderRadius: '12px', fontSize: '11.5px', textAlign: 'left' }}>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', color: 'var(--accent-amber)', marginBottom: '8px', fontWeight: 700 }}>
                <AlertTriangle size={14} />
                <span>Analizador de Acceso Táctico</span>
              </div>
              {userRoles.includes('Administrator') || userRoles.includes('admin') ? (
                <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  Tenés acceso completo a toda la app satélite TNL porque poseés el rol <strong>Administrator</strong> (Bypass global configurado en el backend).
                </p>
              ) : userPermissions.length > 0 ? (
                <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  El motor central de identidades resolvió <strong>{userPermissions.length} permisos</strong> para tu usuario evaluando la jerarquía de roles de Banco Contactar e inyectó las firmas en vivo.
                </p>
              ) : (
                <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  Tu usuario actual no tiene claims asignados para la aplicación satélite de TNL. ¡Todos los módulos operativos están cerrados de forma segura!
                </p>
              )}
            </div>
          </aside>
        )}

      </main>
    </div>
  );
}

export default App;
