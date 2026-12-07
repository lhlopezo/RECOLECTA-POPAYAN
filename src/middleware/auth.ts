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

export interface AuthRequest extends Request {
  authUser?: AuthUser;
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso no autorizado: falta token de sesión.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado: token vacío.' });
  }

  try {
    // 1. Verificar token local HMAC (si inicia con local.)
    if (token.startsWith('local.')) {
      const payload = verifyLocalSessionToken(token);
      if (!payload) {
        return res.status(401).json({ error: 'Sesión local inválida o expirada.' });
      }
      if (payload.uid === 'recolecta-file-admin') {
        req.authUser = {
          id: 1,
          uid: payload.uid,
          email: payload.email,
          fullName: 'Administrador RECOLECTA',
          roleId: 1,
          roleName: 'superadmin',
          isActive: true,
        };
        return next();
      }
      const user = await getAuthUserByUidOrId({ id: payload.userId });
      if (!user || !user.isActive) {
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
    }

    return res.status(401).json({ error: 'Tipo de sesión no admitido.' });
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(401).json({ error: 'Token de autenticación inválido o expirado.' });
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Autenticación requerida.' });
    }
    if (!allowedRoles.includes(req.authUser.roleName)) {
      return res.status(403).json({
        error: `Permiso insuficiente. Se requiere uno de los roles: ${allowedRoles.join(', ')}.`,
      });
    }
    return next();
  };
}
