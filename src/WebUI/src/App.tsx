import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Users as UsersIcon, 
  Key, 
  Layers, 
  Database, 
  LogOut, 
  Plus, 
  Eye, 
  EyeOff, 
  Check, 
  X, 
  ChevronRight, 
  UserPlus, 
  Settings, 
  Lock, 
  FolderPlus, 
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  RefreshCw,
  Fingerprint
} from 'lucide-react';
import { api } from './services/api';
import type { GamRepository, GamApplication, GamRole, GamUser, GamPermissionDefinition, GamSecurityPolicy, GamAuthenticationType } from './services/api';
import './App.css';

function App() {
  // Navigation & Session
  const [currentPage, setCurrentPage] = useState<string>('login');
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Global Context / State
  const [repositories, setRepositories] = useState<GamRepository[]>([]);
  const [activeRepo, setActiveRepo] = useState<GamRepository | null>(null);
  const [applications, setApplications] = useState<GamApplication[]>([]);
  const [roles, setRoles] = useState<GamRole[]>([]);
  const [users, setUsers] = useState<GamUser[]>([]);
  const [policies, setPolicies] = useState<GamSecurityPolicy[]>([]);
  const [permissions, setPermissions] = useState<Record<number, GamPermissionDefinition[]>>({}); // AppId -> PermList

  // Input states
  // Login
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginRepoId, setLoginRepoId] = useState<number>(1);

  // Creation Modals / Forms
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoNs, setNewRepoNs] = useState('');

  const [newAppName, setNewAppName] = useState('');
  const [newAppClientId, setNewAppClientId] = useState('');
  const [newAppSecret, setNewAppSecret] = useState('');
  const [showSecretAppId, setShowSecretAppId] = useState<number | null>(null);

  const [newPermName, setNewPermName] = useState('');
  const [newPermDesc, setNewPermDesc] = useState('');
  const [activeAppForPerm, setActiveAppForPerm] = useState<number | null>(null);

  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRoleParentId, setNewRoleParentId] = useState<number | null>(null);
  const [activeRoleForPerm, setActiveRoleForPerm] = useState<number | null>(null);
  const [selectedRolePermId, setSelectedRolePermId] = useState<number | null>(null);
  const [selectedRoleAccessType, setSelectedRoleAccessType] = useState<number>(1);

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [activeUserForRole, setActiveUserForRole] = useState<number | null>(null);
  const [selectedUserRoleId, setSelectedUserRoleId] = useState<number | null>(null);

  const [activeUserForOverride, setActiveUserForOverride] = useState<number | null>(null);
  const [selectedUserOverridePermId, setSelectedUserOverridePermId] = useState<number | null>(null);
  const [selectedUserOverrideAccess, setSelectedUserOverrideAccess] = useState<number>(1);

  // Authentication Types State
  const [authTypes, setAuthTypes] = useState<GamAuthenticationType[]>([]);
  const [newAuthName, setNewAuthName] = useState('');
  const [newAuthType, setNewAuthType] = useState('Local');
  const [newAuthClientId, setNewAuthClientId] = useState('');
  const [newAuthClientSecret, setNewAuthClientSecret] = useState('');
  const [newAuthTenantId, setNewAuthTenantId] = useState('');
  const [newAuthIsEnabled, setNewAuthIsEnabled] = useState(true);
  const [editingAuthId, setEditingAuthId] = useState<number | null>(null);
  const [showAuthSecretId, setShowAuthSecretId] = useState<number | null>(null);

  // Initialize
  useEffect(() => {
    if (api.isAuthenticated()) {
      setUsername(api.getCurrentUser());
      loadGlobalData();
      setCurrentPage('dashboard');
    } else {
      loadInitialRepositories();
    }
  }, []);

  const loadInitialRepositories = async () => {
    try {
      const repos = await api.getRepositories();
      setRepositories(repos);
      if (repos.length > 0) {
        setLoginRepoId(repos[0].id);
      }
    } catch (err) {
      console.error("No se pudieron cargar los repositorios iniciales", err);
    }
  };

  const loadGlobalData = async () => {
    setLoading(true);
    try {
      const repos = await api.getRepositories();
      setRepositories(repos);
      
      // Auto-select first repository or keep existing selection
      if (repos.length > 0) {
        const defaultRepo = activeRepo ? repos.find(r => r.id === activeRepo.id) : repos[0];
        const selected = defaultRepo || repos[0];
        setActiveRepo(selected);
        await loadRepositorySpecificData(selected.id);
      }
    } catch (err: any) {
      showError(err.message || "Error al cargar datos globales.");
    } finally {
      setLoading(false);
    }
  };

  const loadRepositorySpecificData = async (repoId: number) => {
    try {
      const [apps, rls, usr, plc, authT] = await Promise.all([
        api.getApplications(repoId),
        api.getRoles(repoId),
        api.getUsers(repoId),
        api.getPolicies(repoId),
        api.getAuthenticationTypes(repoId)
      ]);

      setApplications(apps);
      setRoles(rls);
      setUsers(usr);
      setPolicies(plc);
      setAuthTypes(authT);

      // Load permissions for each application
      const permsMap: Record<number, GamPermissionDefinition[]> = {};
      for (const app of apps) {
        permsMap[app.id] = await api.getPermissions(app.id);
      }
      setPermissions(permsMap);
    } catch (err: any) {
      showError("Error al cargar datos específicos del repositorio: " + err.message);
    }
  };

  const handleRepoChange = async (repo: GamRepository) => {
    setActiveRepo(repo);
    setLoading(true);
    await loadRepositorySpecificData(repo.id);
    setLoading(false);
    showSuccess(`Cambiado al repositorio: ${repo.name}`);
  };

  // Helper Alerts
  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Auth Actions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.login(loginUser, loginPass, loginRepoId);
      setUsername(loginUser);
      await loadGlobalData();
      setCurrentPage('dashboard');
      showSuccess("Autenticación exitosa. ¡Bienvenido!");
    } catch (err: any) {
      showError(err.message || "Usuario, contraseña o repositorio incorrectos.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setUsername(null);
    setCurrentPage('login');
    setLoginPass('');
    showSuccess("Sesión cerrada.");
  };

  // Repository Creation
  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoName || !newRepoNs) return;
    setLoading(true);
    try {
      await api.createRepository(newRepoName, newRepoNs);
      showSuccess(`Repositorio "${newRepoName}" creado con éxito.`);
      setNewRepoName('');
      setNewRepoNs('');
      await loadGlobalData();
    } catch (err: any) {
      showError(err.message || "Error al crear repositorio.");
    } finally {
      setLoading(false);
    }
  };

  const generateAppCredentials = (appName: string) => {
    const slug = appName
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const clientId = slug ? `${slug}-${randomSuffix}` : '';
    
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let secret = '';
    const array = new Uint32Array(24);
    window.crypto.getRandomValues(array);
    for (let i = 0; i < array.length; i++) {
      secret += chars[array[i] % chars.length];
    }
    return { clientId, secret };
  };

  const handleAppNameChange = (name: string) => {
    setNewAppName(name);
    if (name.trim()) {
      const creds = generateAppCredentials(name);
      setNewAppClientId(creds.clientId);
      setNewAppSecret(creds.secret);
    } else {
      setNewAppClientId('');
      setNewAppSecret('');
    }
  };

  const handleRegenerateCredentials = () => {
    if (newAppName.trim()) {
      const creds = generateAppCredentials(newAppName);
      setNewAppClientId(creds.clientId);
      setNewAppSecret(creds.secret);
      showSuccess("Nuevas credenciales auto-generadas.");
    } else {
      showError("Por favor, escribí primero el nombre de la aplicación.");
    }
  };

  // Application Creation
  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !newAppName || !newAppClientId || !newAppSecret) return;
    setLoading(true);
    try {
      await api.createApplication(activeRepo.id, newAppName, newAppClientId, newAppSecret);
      showSuccess(`Aplicación "${newAppName}" registrada con éxito.`);
      setNewAppName('');
      setNewAppClientId('');
      setNewAppSecret('');
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al registrar aplicación.");
    } finally {
      setLoading(false);
    }
  };

  // Permission Creation
  const handleCreatePermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppForPerm || !newPermName || !newPermDesc || !activeRepo) return;
    setLoading(true);
    try {
      await api.createPermission(activeAppForPerm, newPermName, newPermDesc);
      showSuccess(`Permiso "${newPermName}" definido con éxito.`);
      setNewPermName('');
      setNewPermDesc('');
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al definir permiso.");
    } finally {
      setLoading(false);
    }
  };

  // Role Creation
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !newRoleName || !newRoleDesc) return;
    setLoading(true);
    try {
      await api.createRole(activeRepo.id, newRoleName, newRoleDesc, newRoleParentId);
      showSuccess(`Rol "${newRoleName}" registrado con éxito.`);
      setNewRoleName('');
      setNewRoleDesc('');
      setNewRoleParentId(null);
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al registrar rol.");
    } finally {
      setLoading(false);
    }
  };

  // Assign Permission to Role
  const handleAssignPermToRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoleForPerm || !selectedRolePermId || !activeRepo) return;
    setLoading(true);
    try {
      await api.assignPermissionToRole(activeRoleForPerm, selectedRolePermId, selectedRoleAccessType);
      showSuccess("Permiso asignado al rol de manera exitosa.");
      setSelectedRolePermId(null);
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al asignar permiso.");
    } finally {
      setLoading(false);
    }
  };

  // User Registration
  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !newUserName || !newUserEmail || !newUserPass) return;
    setLoading(true);
    try {
      await api.registerUser(newUserName, newUserEmail, newUserPass, activeRepo.id);
      showSuccess(`Usuario "${newUserName}" registrado con éxito.`);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPass('');
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al registrar usuario.");
    } finally {
      setLoading(false);
    }
  };

  // Assign Role to User
  const handleAssignRoleToUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserForRole || !selectedUserRoleId || !activeRepo) return;
    setLoading(true);
    try {
      await api.assignRoleToUser(activeUserForRole, selectedUserRoleId);
      showSuccess("Rol asignado al usuario con éxito.");
      setSelectedUserRoleId(null);
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al asignar rol.");
    } finally {
      setLoading(false);
    }
  };

  // Assign Direct Override Permission to User
  const handleAssignOverrideToUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserForOverride || !selectedUserOverridePermId || !activeRepo) return;
    setLoading(true);
    try {
      await api.assignDirectPermissionToUser(activeUserForOverride, selectedUserOverridePermId, selectedUserOverrideAccess);
      showSuccess("Anulación de permiso directo aplicada con éxito (Allow/Deny Override).");
      setSelectedUserOverridePermId(null);
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al aplicar anulación directa.");
    } finally {
      setLoading(false);
    }
  };

  // CRUD for Authentication Types
  const handleCreateAuthType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !newAuthName || !newAuthType) return;
    setLoading(true);
    try {
      await api.createAuthenticationType(
        activeRepo.id,
        newAuthName,
        newAuthType,
        newAuthClientId || null,
        newAuthClientSecret || null,
        newAuthTenantId || null,
        newAuthIsEnabled
      );
      showSuccess(`Tipo de autenticación "${newAuthName}" registrado con éxito.`);
      resetAuthTypeForm();
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al crear tipo de autenticación.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAuthType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuthId || !newAuthName || !activeRepo) return;
    setLoading(true);
    try {
      await api.updateAuthenticationType(
        editingAuthId,
        newAuthName,
        newAuthClientId || null,
        newAuthClientSecret || null,
        newAuthTenantId || null,
        newAuthIsEnabled
      );
      showSuccess(`Tipo de autenticación "${newAuthName}" actualizado con éxito.`);
      resetAuthTypeForm();
      await loadRepositorySpecificData(activeRepo.id);
    } catch (err: any) {
      showError(err.message || "Error al actualizar tipo de autenticación.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAuthType = async (id: number) => {
    setLoading(true);
    try {
      const isEnabled = await api.toggleAuthenticationType(id);
      showSuccess(`Tipo de autenticación ${isEnabled ? 'habilitado' : 'deshabilitado'} en caliente.`);
      if (activeRepo) {
        await loadRepositorySpecificData(activeRepo.id);
      }
    } catch (err: any) {
      showError(err.message || "Error al alternar estado.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAuthType = async (id: number) => {
    if (!window.confirm("¿Estás seguro de que querés eliminar este tipo de autenticación?")) return;
    setLoading(true);
    try {
      await api.deleteAuthenticationType(id);
      showSuccess("Tipo de autenticación eliminado.");
      if (activeRepo) {
        await loadRepositorySpecificData(activeRepo.id);
      }
    } catch (err: any) {
      showError(err.message || "Error al eliminar tipo de autenticación.");
    } finally {
      setLoading(false);
    }
  };

  const resetAuthTypeForm = () => {
    setNewAuthName('');
    setNewAuthType('Local');
    setNewAuthClientId('');
    setNewAuthClientSecret('');
    setNewAuthTenantId('');
    setNewAuthIsEnabled(true);
    setEditingAuthId(null);
  };

  const startEditAuthType = (at: GamAuthenticationType) => {
    setEditingAuthId(at.id);
    setNewAuthName(at.name);
    setNewAuthType(at.type);
    setNewAuthClientId(at.clientId || '');
    setNewAuthClientSecret(at.clientSecret || '');
    setNewAuthTenantId(at.tenantId || '');
    setNewAuthIsEnabled(at.isEnabled);
  };

  // Navigation Renderer
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <div className="animate-fade-in">
            <h1 className="page-title mb-6" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              Consola del Administrador
            </h1>
            <p className="text-secondary mb-8">Información central del repositorio activo: <strong style={{ color: 'var(--accent-cyan)' }}>{activeRepo?.name}</strong></p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '30px' }}>
              <div className="glass-panel p-6 flex items-center justify-between" style={{ padding: '24px' }}>
                <div>
                  <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Aplicaciones</h3>
                  <span style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{applications.length}</span>
                </div>
                <Layers size={32} style={{ color: 'var(--accent-cyan)' }} />
              </div>
              <div className="glass-panel p-6 flex items-center justify-between" style={{ padding: '24px' }}>
                <div>
                  <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Roles de Seguridad</h3>
                  <span style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{roles.length}</span>
                </div>
                <Shield size={32} style={{ color: 'var(--accent-cyan)' }} />
              </div>
              <div className="glass-panel p-6 flex items-center justify-between" style={{ padding: '24px' }}>
                <div>
                  <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Usuarios Registrados</h3>
                  <span style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{users.length}</span>
                </div>
                <UsersIcon size={32} style={{ color: 'var(--accent-cyan)' }} />
              </div>
              <div className="glass-panel p-6 flex items-center justify-between" style={{ padding: '24px' }}>
                <div>
                  <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Políticas de Seguridad</h3>
                  <span style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{policies.length}</span>
                </div>
                <Lock size={32} style={{ color: 'var(--accent-cyan)' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={20} style={{ color: 'var(--accent-cyan)' }} />
                  Estado del Motor GAM
                </h2>
                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Conexión del Backend:</span>
                    <span className="badge badge-success">Online (API v1)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Base de Datos Conectada:</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>SQL Server (Localhost)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Repositorio Seleccionado:</span>
                    <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{activeRepo?.namespace}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Filtro Deny Overrides:</span>
                    <span className="badge badge-success">Activado (Deny Overrides)</span>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Database size={20} style={{ color: 'var(--accent-cyan)' }} />
                  Otros Repositorios (Tenants)
                </h2>
                <p className="text-secondary mb-4" style={{ fontSize: '14px', marginBottom: '15px' }}>
                  Tenés {repositories.length} repositorios configurados en la misma base de datos.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {repositories.map(r => (
                    <div 
                      key={r.id} 
                      onClick={() => handleRepoChange(r)}
                      style={{ 
                        padding: '12px 16px', 
                        borderRadius: '8px', 
                        background: r.id === activeRepo?.id ? 'rgba(0, 242, 254, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                        border: r.id === activeRepo?.id ? '1px solid var(--accent-cyan)' : '1px solid var(--border-light)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        transition: 'var(--transition-smooth)'
                      }}
                      className="repo-item-hover"
                    >
                      <div>
                        <span style={{ display: 'block', fontWeight: 600, color: r.id === activeRepo?.id ? 'var(--accent-cyan)' : 'var(--text-primary)' }}>{r.name}</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.namespace}</span>
                      </div>
                      {r.id === activeRepo?.id && <span className="badge badge-success" style={{ fontSize: '9px' }}>Activo</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'repositories':
        return (
          <div className="animate-fade-in">
            <h1 className="page-title mb-6" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              Gestión de Repositorios (Tenants)
            </h1>
            <p className="text-secondary mb-8">El GAM soporta arquitectura multi-inquilino. Cada repositorio aísla por completo sus usuarios, roles y aplicaciones.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Registrar Nuevo Repositorio</h2>
                <form onSubmit={handleCreateRepo}>
                  <div className="form-group">
                    <label className="form-label">Nombre del Repositorio</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: Banco Contactar Filial"
                      value={newRepoName} 
                      onChange={e => setNewRepoName(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Namespace Técnico (Identificador único)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: BancoContactar.Filial"
                      value={newRepoNs} 
                      onChange={e => setNewRepoNs(e.target.value)} 
                      required 
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                    <Plus size={18} />
                    Crear Repositorio
                  </button>
                </form>
              </div>

              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Repositorios Activos</h2>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '14px' }}>ID</th>
                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Nombre</th>
                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Namespace</th>
                        <th style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'right' }}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repositories.map(r => (
                        <tr key={r.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}>
                          <td style={{ padding: '16px 8px', fontSize: '14px', color: 'var(--text-secondary)' }}>{r.id}</td>
                          <td style={{ padding: '16px 8px', fontSize: '14px', fontWeight: 600 }}>{r.name}</td>
                          <td style={{ padding: '16px 8px', fontSize: '14px', color: 'var(--accent-cyan)' }}>{r.namespace}</td>
                          <td style={{ padding: '16px 8px', textAlign: 'right' }}>
                            {r.id === activeRepo?.id ? (
                              <span className="badge badge-success" style={{ fontSize: '9px' }}>Activo</span>
                            ) : (
                              <button 
                                onClick={() => handleRepoChange(r)}
                                className="btn btn-secondary" 
                                style={{ padding: '6px 12px', fontSize: '12px' }}
                              >
                                Conectar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );

      case 'applications':
        return (
          <div className="animate-fade-in">
            <h1 className="page-title mb-6" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              Aplicaciones y Permisos
            </h1>
            <p className="text-secondary mb-8">Administrá las aplicaciones cliente del repositorio e introducí las definiciones de los permisos que usarán.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px', marginBottom: '30px' }}>
              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FolderPlus size={20} style={{ color: 'var(--accent-cyan)' }} />
                  Registrar Aplicación
                </h2>
                <form onSubmit={handleCreateApp}>
                  <div className="form-group">
                    <label className="form-label">Nombre de la Aplicación</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: Core Portal Web"
                      value={newAppName} 
                      onChange={e => handleAppNameChange(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Client ID (Identificador de API)</label>
                      <button 
                        type="button" 
                        onClick={handleRegenerateCredentials}
                        style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600, padding: 0 }}
                      >
                        <RefreshCw size={12} /> Auto-generar
                      </button>
                    </div>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: core-portal-web-id"
                      value={newAppClientId} 
                      onChange={e => setNewAppClientId(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client Secret (Secreto de cifrado)</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      placeholder="Ej: clave-secreta-encriptacion"
                      value={newAppSecret} 
                      onChange={e => setNewAppSecret(e.target.value)} 
                      required 
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                    <Plus size={18} />
                    Registrar Aplicación
                  </button>
                </form>
              </div>

              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Aplicaciones Registradas</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {applications.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      <HelpCircle size={32} style={{ marginBottom: '10px', opacity: 0.5 }} />
                      No hay aplicaciones registradas en este repositorio.
                    </div>
                  ) : (
                    applications.map(app => (
                      <div key={app.id} style={{ padding: '20px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.01)', border: '1px solid var(--border-light)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div>
                            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', display: 'block' }}>{app.name}</span>
                            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>ID de Cliente: <code>{app.clientId}</code></span>
                          </div>
                          <button 
                            onClick={() => setActiveAppForPerm(activeAppForPerm === app.id ? null : app.id)}
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '11px' }}
                          >
                            {activeAppForPerm === app.id ? "Cerrar Permisos" : "+ Definir Permiso"}
                          </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: 'var(--text-muted)', background: 'rgba(0, 0, 0, 0.2)', padding: '8px 12px', borderRadius: '6px', marginBottom: '12px' }}>
                          <Key size={14} style={{ color: 'var(--accent-cyan)' }} />
                          <span>Secreto:</span>
                          <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                            {showSecretAppId === app.id ? app.clientSecret : "••••••••••••••••••••••••"}
                          </span>
                          <button 
                            type="button" 
                            style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', marginLeft: 'auto' }}
                            onClick={() => setShowSecretAppId(showSecretAppId === app.id ? null : app.id)}
                          >
                            {showSecretAppId === app.id ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>

                        {/* Add Permission Form inline */}
                        {activeAppForPerm === app.id && (
                          <div style={{ background: 'rgba(0, 242, 254, 0.02)', border: '1px solid rgba(0, 242, 254, 0.2)', padding: '15px', borderRadius: '8px', marginBottom: '15px' }} className="animate-fade-in">
                            <h4 style={{ fontSize: '13px', marginBottom: '10px', color: 'var(--accent-cyan)' }}>Definir nuevo permiso para {app.name}</h4>
                            <form onSubmit={handleCreatePermission} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                              <input 
                                type="text" 
                                className="form-input" 
                                placeholder="Clave (Ej: user_create)" 
                                style={{ flex: '1 1 150px', padding: '8px 12px', fontSize: '13px' }}
                                value={newPermName}
                                onChange={e => setNewPermName(e.target.value)}
                                required
                              />
                              <input 
                                type="text" 
                                className="form-input" 
                                placeholder="Descripción corta" 
                                style={{ flex: '2 1 200px', padding: '8px 12px', fontSize: '13px' }}
                                value={newPermDesc}
                                onChange={e => setNewPermDesc(e.target.value)}
                                required
                              />
                              <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                                Guardar
                              </button>
                            </form>
                          </div>
                        )}

                        {/* Permissions defined list */}
                        <div>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Permisos definidos:</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {(!permissions[app.id] || permissions[app.id].length === 0) ? (
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ninguno. Hacé clic en "+ Definir Permiso" arriba.</span>
                            ) : (
                              permissions[app.id].map(p => (
                                <span 
                                  key={p.id} 
                                  title={p.description}
                                  style={{ padding: '4px 10px', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-light)', fontSize: '12px', fontFamily: 'monospace' }}
                                >
                                  {p.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'roles':
        return (
          <div className="animate-fade-in">
            <h1 className="page-title mb-6" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              Roles Jerárquicos y Permisos
            </h1>
            <p className="text-secondary mb-8">El GAM jerarquiza los roles de seguridad. Un rol padre hereda automáticamente todos los permisos de sus roles hijos.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Registrar Rol</h2>
                <form onSubmit={handleCreateRole}>
                  <div className="form-group">
                    <label className="form-label">Nombre del Rol</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: Supervisor de Ventas"
                      value={newRoleName} 
                      onChange={e => setNewRoleName(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Descripción</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: Puede aprobar operaciones menores"
                      value={newRoleDesc} 
                      onChange={e => setNewRoleDesc(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rol Padre (Opcional - Estructura Jerárquica)</label>
                    <select 
                      className="form-input"
                      value={newRoleParentId || ''}
                      onChange={e => setNewRoleParentId(e.target.value ? Number(e.target.value) : null)}
                    >
                      <option value="">-- Sin Rol Padre (Rol Raíz) --</option>
                      {roles.map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                    <Plus size={18} />
                    Guardar Rol
                  </button>
                </form>
              </div>

              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Relaciones Jerárquicas y Permisos</h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {roles.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      No hay roles configurados en este repositorio.
                    </div>
                  ) : (
                    roles.map(role => {
                      const parent = roles.find(r => r.id === role.parentRoleId);
                      return (
                        <div key={role.id} style={{ padding: '20px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.01)', border: '1px solid var(--border-light)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                            <div>
                              <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{role.name}</span>
                              {parent && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--accent-cyan)', marginTop: '4px' }}>
                                  Hereda de (Hijo de): <strong>{parent.name}</strong>
                                </span>
                              )}
                              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{role.description}</p>
                            </div>
                            
                            <button 
                              onClick={() => setActiveRoleForPerm(activeRoleForPerm === role.id ? null : role.id)}
                              className="btn btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '11px' }}
                            >
                              {activeRoleForPerm === role.id ? "Cerrar Permisos" : "+ Asignar Permiso"}
                            </button>
                          </div>

                          {/* Assign Permission to Role inline */}
                          {activeRoleForPerm === role.id && (
                            <div style={{ background: 'rgba(0, 242, 254, 0.02)', border: '1px solid rgba(0, 242, 254, 0.2)', padding: '15px', borderRadius: '8px', marginBottom: '15px' }} className="animate-fade-in">
                              <h4 style={{ fontSize: '13px', marginBottom: '10px', color: 'var(--accent-cyan)' }}>Asignar permiso a {role.name}</h4>
                              <form onSubmit={handleAssignPermToRole} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <select 
                                  className="form-input" 
                                  style={{ flex: '2 1 200px', padding: '8px 12px', fontSize: '13px' }}
                                  value={selectedRolePermId || ''}
                                  onChange={e => setSelectedRolePermId(e.target.value ? Number(e.target.value) : null)}
                                  required
                                >
                                  <option value="">-- Seleccionar Permiso --</option>
                                  {Object.keys(permissions).flatMap(appId => permissions[Number(appId)]).map(p => (
                                    <option key={p.id} value={p.id}>{p.name} ({p.description})</option>
                                  ))}
                                </select>
                                <select 
                                  className="form-input" 
                                  style={{ flex: '1 1 100px', padding: '8px 12px', fontSize: '13px' }}
                                  value={selectedRoleAccessType}
                                  onChange={e => setSelectedRoleAccessType(Number(e.target.value))}
                                >
                                  <option value={1}>ALLOW (Permitir)</option>
                                  <option value={2}>DENY (Denegar)</option>
                                  <option value={0}>BLOCK (Bloquear)</option>
                                </select>
                                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                                  Guardar
                                </button>
                              </form>
                            </div>
                          )}

                          {/* Role permissions list */}
                          <div>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Permisos del Rol:</span>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {!role.rolePermissions || role.rolePermissions.length === 0 ? (
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ninguno.</span>
                              ) : (
                                role.rolePermissions.map(rp => {
                                  // Find permission definition
                                  const permDef = Object.keys(permissions)
                                    .flatMap(appId => permissions[Number(appId)])
                                    .find(p => p.id === rp.permissionDefinitionId);
                                  
                                  const isAllow = rp.accessType === 1;
                                  const isDeny = rp.accessType === 2;

                                  return (
                                    <span 
                                      key={rp.permissionDefinitionId}
                                      className={`badge ${isAllow ? 'badge-success' : isDeny ? 'badge-danger' : 'badge-warning'}`}
                                      style={{ fontSize: '11px', fontFamily: 'monospace' }}
                                    >
                                      {permDef?.name || `Permiso #${rp.permissionDefinitionId}`}: {isAllow ? "ALLOW" : isDeny ? "DENY" : "BLOCK"}
                                    </span>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'users':
        return (
          <div className="animate-fade-in">
            <h1 className="page-title mb-6" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              Directorio de Usuarios y Anulaciones Directas (Overrides)
            </h1>
            <p className="text-secondary mb-8">Registrá usuarios, asigná roles y configurá anulaciones de permisos directas que sobrepasan la herencia de los roles.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Registrar Usuario</h2>
                <form onSubmit={handleRegisterUser}>
                  <div className="form-group">
                    <label className="form-label">Nombre de Usuario</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: wgarcia"
                      value={newUserName} 
                      onChange={e => setNewUserName(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Correo Electrónico</label>
                    <input 
                      type="email" 
                      className="form-input" 
                      placeholder="Ej: wgarcia@contactar.com.co"
                      value={newUserEmail} 
                      onChange={e => setNewUserEmail(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contraseña inicial</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      placeholder="Ej: ClaveSegura2026!"
                      value={newUserPass} 
                      onChange={e => setNewUserPass(e.target.value)} 
                      required 
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                    <UserPlus size={18} />
                    Registrar Usuario
                  </button>
                </form>
              </div>

              <div className="glass-panel p-8" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)' }}>Usuarios Activos y Permisos</h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {users.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                      No hay usuarios registrados en este repositorio.
                    </div>
                  ) : (
                    users.map(user => {
                      const userRoleNames = user.userRoles?.map(ur => {
                        const r = roles.find(rl => rl.id === ur.roleId);
                        return r ? r.name : `Rol #${ur.roleId}`;
                      }) || [];

                      return (
                        <div key={user.id} style={{ padding: '20px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.01)', border: '1px solid var(--border-light)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                            <div>
                              <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{user.username}</span>
                              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>{user.email}</span>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                                <span className="badge badge-success" style={{ fontSize: '9px' }}>{user.status === 1 ? "Activo" : "Inactivo"}</span>
                                {userRoleNames.map((rn, idx) => (
                                  <span key={idx} style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(0, 242, 254, 0.1)', border: '1px solid rgba(0, 242, 254, 0.2)', fontSize: '10px', color: 'var(--accent-cyan)' }}>
                                    {rn}
                                  </span>
                                ))}
                              </div>
                            </div>
                            
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button 
                                onClick={() => {
                                  setActiveUserForRole(activeUserForRole === user.id ? null : user.id);
                                  setActiveUserForOverride(null);
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '11px' }}
                              >
                                {activeUserForRole === user.id ? "Cerrar" : "+ Asignar Rol"}
                              </button>
                              <button 
                                onClick={() => {
                                  setActiveUserForOverride(activeUserForOverride === user.id ? null : user.id);
                                  setActiveUserForRole(null);
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '11px', borderColor: 'var(--accent-cyan)', color: 'var(--accent-cyan)' }}
                              >
                                {activeUserForOverride === user.id ? "Cerrar" : "Override Directo"}
                              </button>
                            </div>
                          </div>

                          {/* Assign Role Form inline */}
                          {activeUserForRole === user.id && (
                            <div style={{ background: 'rgba(0, 242, 254, 0.02)', border: '1px solid rgba(0, 242, 254, 0.2)', padding: '15px', borderRadius: '8px', marginBottom: '15px' }} className="animate-fade-in">
                              <h4 style={{ fontSize: '13px', marginBottom: '10px', color: 'var(--accent-cyan)' }}>Asignar Rol a {user.username}</h4>
                              <form onSubmit={handleAssignRoleToUser} style={{ display: 'flex', gap: '10px' }}>
                                <select 
                                  className="form-input" 
                                  style={{ padding: '8px 12px', fontSize: '13px' }}
                                  value={selectedUserRoleId || ''}
                                  onChange={e => setSelectedUserRoleId(e.target.value ? Number(e.target.value) : null)}
                                  required
                                >
                                  <option value="">-- Seleccionar Rol --</option>
                                  {roles.map(r => (
                                    <option key={r.id} value={r.id}>{r.name}</option>
                                  ))}
                                </select>
                                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                                  Guardar
                                </button>
                              </form>
                            </div>
                          )}

                          {/* Assign Override Permission Form inline */}
                          {activeUserForOverride === user.id && (
                            <div style={{ background: 'rgba(255, 13, 87, 0.02)', border: '1px solid rgba(255, 13, 87, 0.2)', padding: '15px', borderRadius: '8px', marginBottom: '15px' }} className="animate-fade-in">
                              <h4 style={{ fontSize: '13px', marginBottom: '10px', color: 'var(--accent-crimson)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <AlertTriangle size={14} />
                                Anulación de Permiso Directo para {user.username}
                              </h4>
                              <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                                Las asignaciones directas de usuario anulan y toman precedencia sobre cualquier permiso heredado de sus roles.
                              </p>
                              <form onSubmit={handleAssignOverrideToUser} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <select 
                                  className="form-input" 
                                  style={{ flex: '2 1 200px', padding: '8px 12px', fontSize: '13px' }}
                                  value={selectedUserOverridePermId || ''}
                                  onChange={e => setSelectedUserOverridePermId(e.target.value ? Number(e.target.value) : null)}
                                  required
                                >
                                  <option value="">-- Seleccionar Permiso --</option>
                                  {Object.keys(permissions).flatMap(appId => permissions[Number(appId)]).map(p => (
                                    <option key={p.id} value={p.id}>{p.name} ({p.description})</option>
                                  ))}
                                </select>
                                <select 
                                  className="form-input" 
                                  style={{ flex: '1 1 100px', padding: '8px 12px', fontSize: '13px' }}
                                  value={selectedUserOverrideAccess}
                                  onChange={e => setSelectedUserOverrideAccess(Number(e.target.value))}
                                >
                                  <option value={1}>ALLOW (Permitir forzado)</option>
                                  <option value={2}>DENY (Denegar forzado)</option>
                                  <option value={0}>BLOCK (Bloquear)</option>
                                </select>
                                <button type="submit" className="btn btn-primary" style={{ background: 'var(--accent-crimson)', color: '#fff', padding: '8px 16px', fontSize: '13px', borderColor: 'var(--accent-crimson)' }}>
                                  Aplicar Override
                                </button>
                              </form>
                            </div>
                          )}

                          {/* Overrides List */}
                          <div style={{ marginTop: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>Anulaciones de Permiso Directas (Overrides):</span>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {!user.userPermissions || user.userPermissions.length === 0 ? (
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ninguna anulación directa configurada.</span>
                              ) : (
                                user.userPermissions.map(up => {
                                  const permDef = Object.keys(permissions)
                                    .flatMap(appId => permissions[Number(appId)])
                                    .find(p => p.id === up.permissionDefinitionId);

                                  const isAllow = up.accessType === 1;
                                  const isDeny = up.accessType === 2;

                                  return (
                                    <span 
                                      key={up.permissionDefinitionId}
                                      className={`badge ${isAllow ? 'badge-success' : isDeny ? 'badge-danger' : 'badge-warning'}`}
                                      style={{ fontSize: '11px', fontFamily: 'monospace', textTransform: 'none' }}
                                    >
                                      {permDef?.name || `Permiso #${up.permissionDefinitionId}`}: {isAllow ? "FORCE_ALLOW" : isDeny ? "FORCE_DENY" : "FORCE_BLOCK"}
                                    </span>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'authenticationTypes':
        return (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h1 className="page-title" style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 800, marginBottom: '8px' }}>
                  Tipos de Autenticación (GAM Engine)
                </h1>
                <p className="text-secondary">
                  Desacoplamiento total de credenciales corporativas y federación. Los clientes leen la DB de forma dinámica.
                </p>
              </div>
              <button 
                onClick={resetAuthTypeForm}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', border: '1px solid var(--border-light)' }}
              >
                <RefreshCw size={16} /> Limpiar Formulario
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
              {/* Left Side: List of configured auth types + Stubs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="glass-panel p-8" style={{ padding: '30px' }}>
                  <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Fingerprint size={22} style={{ color: 'var(--accent-cyan)' }} />
                    Proveedores en Repositorio
                  </h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {authTypes.map(at => {
                      const isLocal = at.type === 'Local';
                      return (
                        <div 
                          key={at.id} 
                          style={{ 
                            padding: '20px', 
                            borderRadius: '12px', 
                            background: at.isEnabled ? 'rgba(255,255,255,0.01)' : 'rgba(255,255,255,0.003)', 
                            border: at.isEnabled ? '1px solid var(--border-light)' : '1px solid rgba(255,255,255,0.05)',
                            opacity: at.isEnabled ? 1 : 0.6,
                            transition: 'all 0.3s ease'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>{at.name}</span>
                                <span className={`badge ${isLocal ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                                  {at.type}
                                </span>
                              </div>
                              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ID del Proveedor: GAM_{at.id}</span>
                            </div>

                            {/* Neon Switch */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <span style={{ fontSize: '12px', color: at.isEnabled ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                                {at.isEnabled ? 'Habilitado' : 'Desactivado'}
                              </span>
                              <div 
                                onClick={() => handleToggleAuthType(at.id)}
                                style={{
                                  width: '46px',
                                  height: '24px',
                                  borderRadius: '12px',
                                  background: at.isEnabled ? 'rgba(0, 242, 254, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                                  border: at.isEnabled ? '1px solid var(--accent-cyan)' : '1px solid var(--border-light)',
                                  position: 'relative',
                                  cursor: 'pointer',
                                  transition: 'all 0.2s ease',
                                  boxShadow: at.isEnabled ? '0 0 10px rgba(0, 242, 254, 0.2)' : 'none'
                                }}
                              >
                                <div 
                                  style={{
                                    width: '18px',
                                    height: '18px',
                                    borderRadius: '50%',
                                    background: at.isEnabled ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                                    position: 'absolute',
                                    top: '2px',
                                    left: at.isEnabled ? '24px' : '3px',
                                    transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {!isLocal && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', background: 'rgba(0,0,0,0.15)', padding: '12px', borderRadius: '8px', marginBottom: '14px', fontFamily: 'monospace', border: '1px solid rgba(255,255,255,0.02)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Client ID:</span>
                                <span style={{ color: 'var(--text-primary)' }}>{at.clientId || 'No configurado'}</span>
                              </div>
                              {at.tenantId && (
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>Tenant ID:</span>
                                  <span style={{ color: 'var(--text-primary)' }}>{at.tenantId}</span>
                                </div>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Client Secret:</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ color: showAuthSecretId === at.id ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                                    {showAuthSecretId === at.id ? at.clientSecret : '••••••••••••••••••••••••'}
                                  </span>
                                  <button 
                                    onClick={() => setShowAuthSecretId(showAuthSecretId === at.id ? null : at.id)}
                                    style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', padding: 0 }}
                                  >
                                    {showAuthSecretId === at.id ? <EyeOff size={13} /> : <Eye size={13} />}
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button 
                              onClick={() => startEditAuthType(at)}
                              className="btn btn-secondary" 
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Editar
                            </button>
                            <button 
                              onClick={() => handleDeleteAuthType(at.id)}
                              className="btn btn-secondary" 
                              style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'rgba(255,13,87,0.3)', color: 'var(--accent-crimson)' }}
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* VISUAL STUBS representing other enterprise providers */}
                <div className="glass-panel p-8" style={{ padding: '30px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', color: 'var(--text-secondary)' }}>
                    Proveedores Empresariales Adicionales (Stubs GAM)
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ padding: '16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.005)', border: '1px dashed rgba(255, 255, 255, 0.05)', position: 'relative' }}>
                      <span className="badge badge-warning" style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '8px' }}>Enterprise</span>
                      <h4 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '4px' }}>Google Cloud</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Mapeo OAuth 2.0 y soporte G-Suite corporativo.</p>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.005)', border: '1px dashed rgba(255, 255, 255, 0.05)', position: 'relative' }}>
                      <span className="badge badge-warning" style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '8px' }}>Enterprise</span>
                      <h4 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '4px' }}>Active Directory LDAP</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Sincronización directa con Windows Server e IIS.</p>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.005)', border: '1px dashed rgba(255, 255, 255, 0.05)', position: 'relative', gridColumn: 'span 2' }}>
                      <span className="badge badge-warning" style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '8px' }}>Enterprise</span>
                      <h4 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '4px' }}>SAML 2.0 (Okta / Ping Identity)</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Federación completa con firma de metadatos XML.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Configuration form */}
              <div className="glass-panel p-8" style={{ padding: '30px', height: 'fit-content' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '8px', color: 'var(--text-primary)' }}>
                  {editingAuthId ? 'Editar Proveedor de Identidad' : 'Configurar Proveedor de Identidad'}
                </h2>
                <p className="text-secondary mb-6" style={{ fontSize: '13px' }}>
                  {editingAuthId 
                    ? 'Modificá las credenciales asignadas al proveedor seleccionado.' 
                    : 'Agregá un nuevo mecanismo de autenticación para el repositorio activo.'}
                </p>

                <form onSubmit={editingAuthId ? handleUpdateAuthType : handleCreateAuthType}>
                  <div className="form-group">
                    <label className="form-label">Nombre del Proveedor</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ej: Microsoft Entra ID - Corporativo"
                      value={newAuthName}
                      onChange={e => setNewAuthName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tipo de Conexión</label>
                    <select 
                      className="form-input"
                      value={newAuthType}
                      onChange={e => {
                        setNewAuthType(e.target.value);
                        if (e.target.value === 'Local') {
                          setNewAuthClientId('');
                          setNewAuthClientSecret('');
                          setNewAuthTenantId('');
                        }
                      }}
                      disabled={!!editingAuthId}
                    >
                      <option value="Local">Local (Base de datos GAM)</option>
                      <option value="Microsoft">Microsoft Entra ID (Federado)</option>
                      <option value="OAuth2">Protocolo Genérico OAuth 2.0 / OIDC</option>
                    </select>
                  </div>

                  {newAuthType !== 'Local' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }} className="animate-fade-in">
                      <div className="form-group">
                        <label className="form-label">Client ID (Id de Aplicación en Azure/IDP)</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="Ej: e5c3f309-88c9-4a92-96db-bc086fa2277d"
                          value={newAuthClientId}
                          onChange={e => setNewAuthClientId(e.target.value)}
                          required
                        />
                      </div>

                      {newAuthType === 'Microsoft' && (
                        <div className="form-group">
                          <label className="form-label">Tenant ID (Directorio de la Organización - Opcional)</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Ej: common o id-de-tenant-directorio"
                            value={newAuthTenantId}
                            onChange={e => setNewAuthTenantId(e.target.value)}
                          />
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                            Usa <code>common</code> para cuentas multitenant o el GUID de tu organización para cuentas de único directorio.
                          </span>
                        </div>
                      )}

                      <div className="form-group">
                        <label className="form-label">Client Secret (Secreto del Cliente)</label>
                        <input 
                          type="password" 
                          className="form-input" 
                          placeholder="Ej: abc123XYZ~clave-secreta-idp"
                          value={newAuthClientSecret}
                          onChange={e => setNewAuthClientSecret(e.target.value)}
                          required={!editingAuthId}
                        />
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                          El secreto se encripta y se almacena de forma 100% segura en SQL Server. Nunca se expone a endpoints públicos.
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '20px' }}>
                    <input 
                      type="checkbox" 
                      id="authIsEnabled"
                      style={{ cursor: 'pointer' }}
                      checked={newAuthIsEnabled}
                      onChange={e => setNewAuthIsEnabled(e.target.checked)}
                    />
                    <label htmlFor="authIsEnabled" style={{ fontSize: '14px', color: 'var(--text-primary)', cursor: 'pointer', margin: 0 }}>
                      Habilitar inmediatamente este tipo de autenticación
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '30px' }}>
                    {editingAuthId && (
                      <button 
                        type="button" 
                        onClick={resetAuthTypeForm}
                        className="btn btn-secondary" 
                        style={{ flex: 1 }}
                      >
                        Cancelar
                      </button>
                    )}
                    <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                      {editingAuthId ? 'Guardar Cambios' : 'Registrar Proveedor'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        );

      default:
        return <div>Página no encontrada</div>;
    }
  };

  // Full Screen Login Screen
  if (currentPage === 'login') {
    return (
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '100vh', 
          padding: '20px',
          backgroundImage: 'radial-gradient(circle at center, #101826 0%, #06080c 100%)' 
        }}
      >
        <div 
          className="glass-panel pulse-glow-cyan" 
          style={{ 
            maxWidth: '450px', 
            width: '100%', 
            padding: '40px',
            animation: 'fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards' 
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div 
              style={{ 
                display: 'inline-flex', 
                padding: '16px', 
                borderRadius: '16px', 
                background: 'rgba(0, 242, 254, 0.05)', 
                border: '1px solid rgba(0, 242, 254, 0.2)',
                marginBottom: '16px'
              }}
            >
              <Shield size={36} style={{ color: 'var(--accent-cyan)' }} />
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginBottom: '8px' }}>
              GAM Backoffice
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              Banco Contactar · Identity Management
            </p>
          </div>

          {errorMsg && (
            <div style={{ background: 'rgba(255, 13, 87, 0.05)', border: '1px solid rgba(255, 13, 87, 0.2)', padding: '12px 16px', borderRadius: '8px', color: 'var(--accent-crimson)', fontSize: '13px', marginBottom: '20px' }}>
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px 16px', borderRadius: '8px', color: '#10b981', fontSize: '13px', marginBottom: '20px' }}>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Repositorio de Seguridad</label>
              <select 
                className="form-input"
                value={loginRepoId}
                onChange={e => setLoginRepoId(Number(e.target.value))}
              >
                {repositories.length === 0 ? (
                  <option value={1}>Banco Contactar</option>
                ) : (
                  repositories.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Nombre de Usuario</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Ej: admin"
                value={loginUser}
                onChange={e => setLoginUser(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label">Contraseña</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="••••••••••••"
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '14px', fontSize: '15px' }}
              disabled={loading}
            >
              {loading ? "Autenticando..." : "Ingresar a la Consola"}
            </button>
          </form>

          <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
            <span>Acceso Seguro · Desarrollado bajo Clean Architecture</span>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard / Backoffice Main Screen
  return (
    <div className="app-container">
      {/* Sidebar Panel */}
      <aside 
        style={{ 
          width: '280px', 
          background: 'var(--bg-secondary)', 
          borderRight: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'sticky',
          top: 0
        }}
      >
        {/* Brand */}
        <div style={{ padding: '30px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-light)' }}>
          <Shield size={24} style={{ color: 'var(--accent-cyan)' }} />
          <div>
            <span style={{ fontSize: '16px', fontWeight: 800, fontFamily: 'var(--font-display)', display: 'block' }}>GAM Console</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Banco Contactar</span>
          </div>
        </div>

        {/* Navigation Options */}
        <nav style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <button 
            onClick={() => setCurrentPage('dashboard')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'dashboard' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'dashboard' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'dashboard' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Layers size={18} />
            Dashboard
          </button>

          <button 
            onClick={() => setCurrentPage('repositories')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'repositories' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'repositories' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'repositories' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Database size={18} />
            Repositorios
          </button>

          <button 
            onClick={() => setCurrentPage('applications')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'applications' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'applications' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'applications' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Key size={18} />
            Aplicaciones
          </button>

          <button 
            onClick={() => setCurrentPage('roles')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'roles' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'roles' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'roles' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Shield size={18} />
            Roles
          </button>

          <button 
            onClick={() => setCurrentPage('users')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'users' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'users' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'users' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <UsersIcon size={18} />
            Usuarios
          </button>

          <button 
            onClick={() => setCurrentPage('authenticationTypes')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: currentPage === 'authenticationTypes' ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
              color: currentPage === 'authenticationTypes' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontWeight: currentPage === 'authenticationTypes' ? 600 : 500,
              textAlign: 'left', width: '100%', transition: 'var(--transition-smooth)'
            }}
            className="sidebar-btn-hover"
          >
            <Fingerprint size={18} />
            Tipos de Autenticación
          </button>
        </nav>

        {/* User Card */}
        <div style={{ padding: '24px', borderTop: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>ADMINISTRADOR</span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{username}</span>
          </div>
          <button 
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '6px' }}
            title="Cerrar Sesión"
            className="logout-btn-hover"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main View Area */}
      <main className="main-content">
        {/* Top Header Navigation */}
        <header 
          style={{ 
            height: '80px', 
            background: 'var(--bg-primary)', 
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 30px',
            position: 'sticky',
            top: 0,
            zIndex: 10
          }}
        >
          {/* Active Repository Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>Repositorio Activo:</span>
            <select 
              className="form-input" 
              style={{ width: '220px', padding: '8px 12px', fontSize: '13px', background: 'var(--bg-secondary)', borderColor: 'var(--border-light)' }}
              value={activeRepo?.id || ''}
              onChange={e => {
                const selected = repositories.find(r => r.id === Number(e.target.value));
                if (selected) handleRepoChange(selected);
              }}
            >
              {repositories.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>

          {/* Connection Status indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></span>
            <span>Localhost:5273 (C# 10)</span>
          </div>
        </header>

        {/* Global Notifications */}
        {errorMsg && (
          <div style={{ margin: '20px 30px 0', background: 'rgba(255, 13, 87, 0.05)', border: '1px solid rgba(255, 13, 87, 0.2)', padding: '12px 16px', borderRadius: '8px', color: 'var(--accent-crimson)', fontSize: '13px' }} className="animate-fade-in">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div style={{ margin: '20px 30px 0', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px 16px', borderRadius: '8px', color: '#10b981', fontSize: '13px' }} className="animate-fade-in">
            {successMsg}
          </div>
        )}

        {/* Page Inner Content */}
        <div className="page-container">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

export default App;
