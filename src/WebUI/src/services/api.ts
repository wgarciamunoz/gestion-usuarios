// GAM Backoffice Frontend API Service

export interface GamRepository {
  id: number;
  name: string;
  namespace: string;
}

export interface GamSecurityPolicy {
  id: number;
  repositoryId: number;
  name: string;
  passwordExpirationDays: number;
  minPasswordLength: number;
  sessionTimeoutMinutes: number;
}

export interface GamApplication {
  id: number;
  repositoryId: number;
  name: string;
  clientId: string;
  clientSecret: string;
}

export interface GamAuthenticationType {
  id: number;
  repositoryId: number;
  name: string;
  type: string; // "Local", "Microsoft", "OAuth2"
  clientId?: string | null;
  clientSecret?: string | null;
  tenantId?: string | null;
  isEnabled: boolean;
}

export interface GamPermissionDefinition {
  id: number;
  applicationId: number;
  name: string;
  description: string;
}

export interface GamRolePermission {
  roleId: number;
  permissionDefinitionId: number;
  accessType: number; // 0 = Block, 1 = Allow, 2 = Deny
}

export interface GamRole {
  id: number;
  repositoryId: number;
  name: string;
  description: string;
  parentRoleId?: number | null;
  rolePermissions?: GamRolePermission[];
}

export interface GamUserRole {
  userId: number;
  roleId: number;
}

export interface GamUserPermission {
  userId: number;
  permissionDefinitionId: number;
  accessType: number;
}

export interface GamUserAttribute {
  userId: number;
  key: string;
  value: string;
}

export interface GamUser {
  id: number;
  repositoryId: number;
  securityPolicyId?: number | null;
  username: string;
  email: string;
  status: number; // 0 = Inactive, 1 = Active, 2 = Blocked
  userRoles?: GamUserRole[];
  userPermissions?: GamUserPermission[];
  attributes?: GamUserAttribute[];
}

export interface LoginResponse {
  token: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
}

const BASE_URL = '/api/v1';

// Helper to make fetch calls with auto auth headers
async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('gam_auth_token');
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

  // Handle 201 Created or 204 No Content returning plain text or empty
  if (response.status === 201 || response.status === 204) {
    const text = await response.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as unknown as T;
    }
  }

  return response.json() as Promise<T>;
}

export const api = {
  // --- AUTHENTICATION ---
  login: async (usernameOrEmail: string, password: string, repositoryId: number): Promise<LoginResponse> => {
    const res = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password, repositoryId })
    });
    localStorage.setItem('gam_auth_token', res.token);
    localStorage.setItem('gam_username', res.username);
    return res;
  },

  logout: () => {
    localStorage.removeItem('gam_auth_token');
    localStorage.removeItem('gam_username');
  },

  getCurrentUser: () => {
    return localStorage.getItem('gam_username');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('gam_auth_token');
  },

  // --- REPOSITORIES ---
  getRepositories: (): Promise<GamRepository[]> => {
    return apiFetch<GamRepository[]>('/repositories');
  },

  createRepository: (name: string, namespace: string): Promise<number> => {
    return apiFetch<number>('/repositories', {
      method: 'POST',
      body: JSON.stringify({ name, namespace })
    });
  },

  // --- SECURITY POLICIES ---
  getPolicies: (repositoryId: number): Promise<GamSecurityPolicy[]> => {
    return apiFetch<GamSecurityPolicy[]>(`/policies?repositoryId=${repositoryId}`);
  },

  // --- APPLICATIONS ---
  getApplications: (repositoryId: number): Promise<GamApplication[]> => {
    return apiFetch<GamApplication[]>(`/applications?repositoryId=${repositoryId}`);
  },

  createApplication: (repositoryId: number, name: string, clientId: string, clientSecret: string): Promise<number> => {
    return apiFetch<number>('/applications', {
      method: 'POST',
      body: JSON.stringify({ repositoryId, name, clientId, clientSecret })
    });
  },

  // --- PERMISSIONS DEFINITIONS ---
  getPermissions: (applicationId: number): Promise<GamPermissionDefinition[]> => {
    return apiFetch<GamPermissionDefinition[]>(`/permissions?applicationId=${applicationId}`);
  },

  createPermission: (applicationId: number, name: string, description: string): Promise<number> => {
    return apiFetch<number>('/applications/permissions', {
      method: 'POST',
      body: JSON.stringify({ applicationId, name, description })
    });
  },

  // --- ROLES ---
  getRoles: (repositoryId: number): Promise<GamRole[]> => {
    return apiFetch<GamRole[]>(`/roles?repositoryId=${repositoryId}`);
  },

  createRole: (repositoryId: number, name: string, description: string, parentRoleId?: number | null): Promise<number> => {
    return apiFetch<number>('/roles', {
      method: 'POST',
      body: JSON.stringify({ repositoryId, name, description, parentRoleId: parentRoleId || null })
    });
  },

  assignPermissionToRole: (roleId: number, permissionDefinitionId: number, accessType: number): Promise<boolean> => {
    return apiFetch<boolean>('/roles/permissions', {
      method: 'POST',
      body: JSON.stringify({ roleId, permissionDefinitionId, accessType })
    });
  },

  // --- USERS ---
  getUsers: (repositoryId: number): Promise<GamUser[]> => {
    return apiFetch<GamUser[]>(`/users?repositoryId=${repositoryId}`);
  },

  registerUser: (username: string, email: string, passwordHash: string, repositoryId: number): Promise<number> => {
    // Note: in clean architecture standard we map register user command which hashes password on the backend.
    return apiFetch<number>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password: passwordHash, repositoryId })
    });
  },

  assignRoleToUser: (userId: number, roleId: number): Promise<boolean> => {
    return apiFetch<boolean>('/users/roles', {
      method: 'POST',
      body: JSON.stringify({ userId, roleId })
    });
  },

  assignDirectPermissionToUser: (userId: number, permissionDefinitionId: number, accessType: number): Promise<boolean> => {
    return apiFetch<boolean>('/users/permissions', {
      method: 'POST',
      body: JSON.stringify({ userId, permissionDefinitionId, accessType })
    });
  },

  // --- AUTHENTICATION TYPES ---
  getAuthenticationTypes: (repositoryId: number): Promise<GamAuthenticationType[]> => {
    return apiFetch<GamAuthenticationType[]>(`/repositories/${repositoryId}/authentication-types`);
  },

  createAuthenticationType: (
    repositoryId: number,
    name: string,
    type: string,
    clientId?: string | null,
    clientSecret?: string | null,
    tenantId?: string | null,
    isEnabled = true
  ): Promise<number> => {
    return apiFetch<number>('/repositories/authentication-types', {
      method: 'POST',
      body: JSON.stringify({ repositoryId, name, type, clientId, clientSecret, tenantId, isEnabled })
    });
  },

  updateAuthenticationType: (
    id: number,
    name: string,
    clientId?: string | null,
    clientSecret?: string | null,
    tenantId?: string | null,
    isEnabled = true
  ): Promise<boolean> => {
    return apiFetch<boolean>(`/repositories/authentication-types/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, clientId, clientSecret, tenantId, isEnabled })
    });
  },

  toggleAuthenticationType: (id: number): Promise<boolean> => {
    return apiFetch<boolean>(`/repositories/authentication-types/${id}/toggle`, {
      method: 'POST'
    });
  },

  deleteAuthenticationType: (id: number): Promise<boolean> => {
    return apiFetch<boolean>(`/repositories/authentication-types/${id}`, {
      method: 'DELETE'
    });
  }
};
