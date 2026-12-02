import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as slaAndNotificationController from '../controllers/slaAndNotification.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, authorize(RoleName.SUPERVISOR));

router.get('/', slaAndNotificationController.listNotifications);

export default router;
