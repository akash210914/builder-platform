import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth/AuthService';
import { validateBody } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await authService.login(req.body.username, req.body.password);
      res.json(result);
    } catch {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid username or password' } });
    }
  })
);

router.post(
  '/refresh',
  validateBody(refreshSchema),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await authService.refresh(req.body.refreshToken);
      res.json(result);
    } catch {
      res.status(401).json({ error: { code: 'TOKEN_INVALID', message: 'Invalid or expired refresh token' } });
    }
  })
);

router.post(
  '/logout',
  requireAuth,
  validateBody(refreshSchema),
  asyncHandler(async (req: Request, res: Response) => {
    authService.logout(req.body.refreshToken);
    res.json({ message: 'Logged out successfully' });
  })
);

export default router;
