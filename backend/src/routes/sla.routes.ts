import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as slaAndNotificationController from '../controllers/slaAndNotification.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { slaSchema, updateSlaSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, authorize(RoleName.SUPERVISOR));

router.get('/', slaAndNotificationController.listSlas);
router.post('/', validateBody(slaSchema), slaAndNotificationController.createSla);
router.put('/:id', validateBody(updateSlaSchema), slaAndNotificationController.updateSla);

export default router;
