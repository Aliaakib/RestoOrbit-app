import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_STATUS, STORAGE_KEYS } from '@/config/constants';
import { env } from '@/config/env';
import { checkIsAdminUser } from '@/screens/dailySales/dailySalesUtils';
import { authService } from '@/services/api/authService';
import { configureHttpClient } from '@/services/api/httpClient';
import { secureStorage } from '@/services/storage/secureStorage';
import { logger } from '@/utils/logger';

export const AuthContext = createContext(null);

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function clearPersistedCredentials() {
  await Promise.all([
    secureStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
    secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
    secureStorage.removeItem(STORAGE_KEYS.USER_SESSION),
    secureStorage.removeItem(STORAGE_KEYS.ORGANIZATION_SESSION),
    secureStorage.removeItem(STORAGE_KEYS.STORE_SESSION),
    secureStorage.removeItem(STORAGE_KEYS.STORES_SESSION),
    secureStorage.removeItem(STORAGE_KEYS.ENABLED_MODULES),
    secureStorage.removeItem(STORAGE_KEYS.MODULE_PERMISSIONS),
  ]);
}

async function persistSessionPayload(payload) {
  const writes = [];
  const token = payload?.token || payload?.accessToken;
  if (token) {
    writes.push(secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token));
  }
  if (payload?.refreshToken) {
    writes.push(secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, payload.refreshToken));
  }
  if (payload?.user) {
    writes.push(secureStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(payload.user)));
  }
  if (payload?.organization !== undefined) {
    writes.push(
      secureStorage.setItem(
        STORAGE_KEYS.ORGANIZATION_SESSION,
        JSON.stringify(payload.organization || null)
      )
    );
  }
  if (payload?.store !== undefined) {
    writes.push(
      secureStorage.setItem(STORAGE_KEYS.STORE_SESSION, JSON.stringify(payload.store || null))
    );
  }
  if (payload?.stores !== undefined) {
    writes.push(
      secureStorage.setItem(
        STORAGE_KEYS.STORES_SESSION,
        JSON.stringify(Array.isArray(payload.stores) ? payload.stores : [])
      )
    );
  }
  if (payload?.enabledModules !== undefined) {
    writes.push(
      secureStorage.setItem(
        STORAGE_KEYS.ENABLED_MODULES,
        JSON.stringify(Array.isArray(payload.enabledModules) ? payload.enabledModules : [])
      )
    );
  }
  if (payload?.modulePermissions !== undefined) {
    writes.push(
      secureStorage.setItem(
        STORAGE_KEYS.MODULE_PERMISSIONS,
        JSON.stringify(Array.isArray(payload.modulePermissions) ? payload.modulePermissions : [])
      )
    );
  }
  await Promise.all(writes);
}

/**
 * Manages authenticated session lifecycle, encrypted token persistence,
 * live /auth/me hydration, organization/store/module state, and 401 cleanup.
 */
export function AuthProvider({ children }) {
  const [status, setStatus] = useState(AUTH_STATUS.LOADING);
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [store, setStore] = useState(null);
  const [stores, setStores] = useState([]);
  const [enabledModules, setEnabledModules] = useState([]);
  const [modulePermissions, setModulePermissions] = useState([]);

  const clearSession = useCallback(async () => {
    await clearPersistedCredentials();
    setUser(null);
    setOrganization(null);
    setStore(null);
    setStores([]);
    setEnabledModules([]);
    setModulePermissions([]);
    setStatus(AUTH_STATUS.UNAUTHENTICATED);
  }, []);

  const applySessionState = useCallback((payload) => {
    if (!payload) return;
    if (payload.user !== undefined) setUser(payload.user);
    if (payload.organization !== undefined) setOrganization(payload.organization);
    if (payload.store !== undefined) setStore(payload.store);
    if (payload.stores !== undefined) {
      setStores(Array.isArray(payload.stores) ? payload.stores : []);
    }
    if (payload.enabledModules !== undefined) {
      setEnabledModules(Array.isArray(payload.enabledModules) ? payload.enabledModules : []);
    }
    if (payload.modulePermissions !== undefined) {
      setModulePermissions(
        Array.isArray(payload.modulePermissions) ? payload.modulePermissions : []
      );
    }
  }, []);

  const loadPersistedSession = useCallback(async () => {
    try {
      const [token, userRaw, orgRaw, storeRaw, storesRaw, modulesRaw, permsRaw] =
        await Promise.all([
          secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
          secureStorage.getItem(STORAGE_KEYS.USER_SESSION),
          secureStorage.getItem(STORAGE_KEYS.ORGANIZATION_SESSION),
          secureStorage.getItem(STORAGE_KEYS.STORE_SESSION),
          secureStorage.getItem(STORAGE_KEYS.STORES_SESSION),
          secureStorage.getItem(STORAGE_KEYS.ENABLED_MODULES),
          secureStorage.getItem(STORAGE_KEYS.MODULE_PERMISSIONS),
        ]);

      if (!token) {
        return { nextStatus: AUTH_STATUS.UNAUTHENTICATED, session: null };
      }

      let session = {
        user: safeJsonParse(userRaw, null),
        organization: safeJsonParse(orgRaw, null),
        store: safeJsonParse(storeRaw, null),
        stores: safeJsonParse(storesRaw, []),
        enabledModules: safeJsonParse(modulesRaw, []),
        modulePermissions: safeJsonParse(permsRaw, []),
      };

      if (!env.isDemoApiMode) {
        try {
          const freshSession = await authService.getCurrentUser();
          if (freshSession?.user) {
            session = {
              user: freshSession.user,
              organization: freshSession.organization ?? session.organization,
              store: freshSession.store ?? session.store,
              stores: Array.isArray(freshSession.stores) ? freshSession.stores : session.stores,
              enabledModules: Array.isArray(freshSession.enabledModules)
                ? freshSession.enabledModules
                : session.enabledModules,
              modulePermissions: Array.isArray(freshSession.modulePermissions)
                ? freshSession.modulePermissions
                : session.modulePermissions,
            };
            await persistSessionPayload(session);
          }
        } catch (err) {
          // If token is invalid/expired (401/403), force re-authentication.
          if (err?.status === 401 || err?.status === 403) {
            throw err;
          }
          // Otherwise (offline / server cold start), keep cached session if we have a user.
          if (!session.user) {
            throw err;
          }
          logger.warn('Could not refresh /auth/me; using cached session.', err?.message);
        }
      }

      return { nextStatus: AUTH_STATUS.AUTHENTICATED, session };
    } catch (error) {
      logger.warn('Session restoration failed; signing out.', error);
      await clearPersistedCredentials();
      return { nextStatus: AUTH_STATUS.UNAUTHENTICATED, session: null };
    }
  }, []);

  const restoreSession = useCallback(async () => {
    const { nextStatus, session } = await loadPersistedSession();
    if (session) {
      applySessionState(session);
    } else {
      setUser(null);
      setOrganization(null);
      setStore(null);
      setStores([]);
      setEnabledModules([]);
      setModulePermissions([]);
    }
    setStatus(nextStatus);
  }, [loadPersistedSession, applySessionState]);

  useEffect(() => {
    configureHttpClient({
      getAccessToken: () => secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
      onUnauthorized: () => {
        clearSession();
      },
    });
  }, [clearSession]);

  useEffect(() => {
    let isMounted = true;

    loadPersistedSession().then(({ nextStatus, session }) => {
      if (!isMounted) return;
      if (session) {
        applySessionState(session);
      }
      setStatus(nextStatus);
    });

    return () => {
      isMounted = false;
    };
  }, [loadPersistedSession, applySessionState]);

  const signInWithSession = useCallback(
    async (result) => {
      const token = result?.token || result?.accessToken;
      if (!token) {
        throw new Error('Authentication response did not include an access token.');
      }

      const normalized = {
        ...result,
        token,
        accessToken: token,
        stores: Array.isArray(result.stores)
          ? result.stores
          : result.store
            ? [result.store]
            : [],
        enabledModules: Array.isArray(result.enabledModules) ? result.enabledModules : [],
        modulePermissions: Array.isArray(result.modulePermissions)
          ? result.modulePermissions
          : [],
      };

      await persistSessionPayload(normalized);
      applySessionState(normalized);
      setStatus(AUTH_STATUS.AUTHENTICATED);
      return normalized.user;
    },
    [applySessionState]
  );

  const signIn = useCallback(
    async (credentials) => {
      const result = await authService.signIn(credentials);
      return await signInWithSession(result);
    },
    [signInWithSession]
  );

  const signOut = useCallback(async () => {
    try {
      await authService.signOut();
    } catch (error) {
      logger.warn('Server sign-out failed; clearing local session anyway.', error);
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const updateOrganizationState = useCallback(async (nextOrg) => {
    setOrganization(nextOrg);
    await secureStorage.setItem(STORAGE_KEYS.ORGANIZATION_SESSION, JSON.stringify(nextOrg || null));
  }, []);

  const isAdmin = useMemo(() => checkIsAdminUser(user), [user]);

  const hasModuleAccess = useCallback(
    (moduleKey) => {
      if (!moduleKey) return true;
      if (isAdmin) return true;
      if (!Array.isArray(enabledModules) || enabledModules.length === 0) return false;
      return enabledModules.includes(moduleKey);
    },
    [isAdmin, enabledModules]
  );

  const value = useMemo(
    () => ({
      status,
      user,
      organization,
      store,
      stores,
      enabledModules,
      modulePermissions,
      isAdmin,
      hasModuleAccess,
      isLoading: status === AUTH_STATUS.LOADING,
      isAuthenticated: status === AUTH_STATUS.AUTHENTICATED,
      signIn,
      signInWithSession,
      signOut,
      restoreSession,
      refreshSession: restoreSession,
      updateOrganizationState,
    }),
    [
      status,
      user,
      organization,
      store,
      stores,
      enabledModules,
      modulePermissions,
      isAdmin,
      hasModuleAccess,
      signIn,
      signInWithSession,
      signOut,
      restoreSession,
      updateOrganizationState,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
