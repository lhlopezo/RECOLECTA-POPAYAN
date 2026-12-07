import type { NextFunction, Request, Response } from 'express';
import { verifyLocalSessionToken } from '../lib/security.ts';
import { getAuthUserByUidOrId } from '../db/repository.ts';

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  roleId: number;
  roleName: string;
  isActive: boolean;
}

export interface AuthRequest extends Request { authUser?: AuthUser; }

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso no autorizado: falta token de sesión.' });
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.length > 4096) {
    return res.status(401).json({ error: 'Token de sesión inválido.' });
  }

  try {
    const payload = verifyLocalSessionToken(token);
    if (!payload) return res.status(401).json({ error: 'Sesión inválida o expirada.' });

    // El administrador por variables de entorno solo se acepta si la configuración
    // continúa presente; cambiar SESSION_SECRET invalida todos sus tokens anteriores.
    if (payload.uid === 'env-admin') {
      const configuredUser = process.env.ADMIN_USERNAME?.trim();
      const configuredPassword = process.env.ADMIN_PASSWORD;
      if (
        payload.userId !== 1 ||
        !configuredUser ||
        !configuredPassword ||
        configuredPassword.length < 14 ||
        /^(REEMPLAZAR|CAMBIAR|CHANGE_ME|YOUR_|TODO)/i.test(configuredPassword.trim()) ||
        payload.email !== configuredUser
      ) {
        return res.status(403).json({ error: 'Acceso administrativo no configurado.' });
      }
      req.authUser = {
        id: 1,
        uid: 'env-admin',
        email: configuredUser,
        fullName: 'Administrador RECOLECTA',
        roleId: 1,
        roleName: 'superadmin',
        isActive: true,
      };
      return next();
    }

    const user = await getAuthUserByUidOrId({ id: payload.userId });
    if (!user || !user.isActive || user.uid !== payload.uid || user.email !== payload.email) {
      return res.status(403).json({ error: 'Usuario inactivo o no autorizado.' });
    }

    req.authUser = {
      id: user.id,
      uid: user.uid,
      email: user.email,
      fullName: user.fullName,
      roleId: user.roleId,
      roleName: user.roleName,
      isActive: user.isActive,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Token de autenticación inválido o expirado.' });
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) return res.status(401).json({ error: 'Autenticación requerida.' });
    if (!allowedRoles.includes(req.authUser.roleName)) {
      return res.status(403).json({ error: 'Permiso insuficiente.' });
    }
    return next();
  };
}
