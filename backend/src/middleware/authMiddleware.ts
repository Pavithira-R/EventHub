import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types';
import { verifyToken } from '../lib/token';
import { AuthService } from '../services/authService';

export const authMiddleware = {
  /**
   * Require authentication: accepts only a valid token in the Authorization header
   */
  async requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const [scheme, token] = (req.headers.authorization ?? '').split(' ');
      const userId = scheme === 'Bearer' && token ? verifyToken(token) : null;
      const user = userId ? await AuthService.findUserById(userId) : null;

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required. Please provide a valid authorization token.',
        });
        return;
      }

      req.user = AuthService.getSafeUser(user) as any;
      next();
    } catch (error) {
      next(error);
    }
  },

  /**
   * Role-checking middleware
   */
  requireRole(...allowedRoles: UserRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required.',
        });
        return;
      }

      const userRole = req.user.role as UserRole;
      const isAllowed =
        allowedRoles.includes(userRole) ||
        (userRole === 'student' && allowedRoles.includes('attendee')) ||
        (userRole === 'attendee' && allowedRoles.includes('student'));

      if (!isAllowed) {
        res.status(403).json({
          success: false,
          message: `Access forbidden: This action requires one of the following roles: [${allowedRoles.join(
            ', '
          )}]. Your current role is '${userRole}'.`,
        });
        return;
      }

      next();
    };
  },
};
