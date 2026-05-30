// TNL - Decoupled API Client & JWT Resolver

export interface LoginResponse {
  token: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface TnlSolicitud {
  id: number;
  colaboradorName: string;
  tipo: 'Vacaciones' | 'Licencia Médica' | 'Día de Cumpleaños' | 'Permiso Personal';
  dias: number;
  fechaInicio: string;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado';
}

const BASE_URL = '/api/v1';

// Base64 JWT Decoder (Lightweight browser-native utility)
export function decodeJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('tnl_auth_token');
  const headers = new Headers(options.headers || {});
  
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errorMsg = 'Error en la petición';
    try {
      const errData = await response.json();
      errorMsg = errData.detail || errData.title || errorMsg;
    } catch {
      // Ignorar si no es JSON
    }
    throw new Error(errorMsg);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // --- AUTHENTICATION AGAINST GAM ---
  login: async (usernameOrEmail: string, password: string): Promise<LoginResponse> => {
    // Note: TNL is registered in Repository 1 (Banco Contactar) by default
    const res = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password, repositoryId: 1 })
    });
    
    localStorage.setItem('tnl_auth_token', res.token);
    localStorage.setItem('tnl_username', res.username);
    localStorage.setItem('tnl_email', res.email);
    
    return res;
  },

  loginFederated: async (token: string, provider: string = 'Microsoft'): Promise<LoginResponse> => {
    const res = await apiFetch<LoginResponse>('/auth/login-federated', {
      method: 'POST',
      body: JSON.stringify({ token, provider, repositoryId: 1 })
    });
    
    localStorage.setItem('tnl_auth_token', res.token);
    localStorage.setItem('tnl_username', res.username);
    localStorage.setItem('tnl_email', res.email);
    
    return res;
  },

  logout: () => {
    localStorage.removeItem('tnl_auth_token');
    localStorage.removeItem('tnl_username');
    localStorage.removeItem('tnl_email');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('tnl_auth_token');
  },

  getCurrentUser: () => {
    return {
      username: localStorage.getItem('tnl_username') || '',
      email: localStorage.getItem('tnl_email') || '',
      token: localStorage.getItem('tnl_auth_token') || ''
    };
  },

  // --- LOCAL SOLICITUDES STORE (MOCKED FOR INTERACTIVE SHOWCASE) ---
  getMockSolicitudes: (): TnlSolicitud[] => {
    const stored = localStorage.getItem('tnl_solicitudes_db');
    if (stored) {
      return JSON.parse(stored);
    }
    const initial: TnlSolicitud[] = [
      { id: 1, colaboradorName: 'Julian Alvarez', tipo: 'Vacaciones', dias: 15, fechaInicio: '2026-06-01', estado: 'Pendiente' },
      { id: 2, colaboradorName: 'Alexis Mac Allister', tipo: 'Licencia Médica', dias: 3, fechaInicio: '2026-05-29', estado: 'Aprobado' },
      { id: 3, colaboradorName: 'Enzo Fernandez', tipo: 'Permiso Personal', dias: 1, fechaInicio: '2026-06-10', estado: 'Pendiente' },
    ];
    localStorage.setItem('tnl_solicitudes_db', JSON.stringify(initial));
    return initial;
  },

  saveMockSolicitudes: (list: TnlSolicitud[]) => {
    localStorage.setItem('tnl_solicitudes_db', JSON.stringify(list));
  },

  // --- ACTIVE AUTH TYPES RESOLUTION (GAM STYLE) ---
  getActiveAuthenticationTypes: (): Promise<any[]> => {
    return apiFetch<any[]>('/repositories/1/authentication-types/active');
  }
};
