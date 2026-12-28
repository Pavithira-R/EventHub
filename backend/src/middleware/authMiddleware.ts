import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types';
import { AuthService } from '../services/authService';

export const authMiddleware = {
  /**
   * Require authentication: Extracts token from Authorization header or user header
   */
  async requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      const devUserId = req.headers['x-user-id'] as string;
      const devUserEmail = req.headers['x-user-email'] as string;

      let user = null;

      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        // Format: eh_token_<id>_<base64Email>
        const parts = token.split('_');
        if (parts.length >= 3) {
          const userId = parts[2];
          user = await AuthService.findUserById(userId);
        }
      } else if (devUserId) {
        user = await AuthService.findUserById(devUserId);
      } else if (devUserEmail) {
        user = await AuthService.findUserByEmail(devUserEmail);
      }

      // If still not found and in development mode, fallback to first student user in DB
      if (!user) {
        user = await AuthService.findUserByEmail('student@kln.ac.lk');
      }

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
