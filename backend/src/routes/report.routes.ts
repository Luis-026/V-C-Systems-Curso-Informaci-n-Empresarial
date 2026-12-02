import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as reportController from '../controllers/report.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, authorize(RoleName.SUPERVISOR));

router.get('/summary', reportController.summary);
router.get('/tickets-by-status', reportController.ticketsByStatus);
router.get('/tickets-by-technician', reportController.ticketsByTechnician);
router.get('/tickets-by-category', reportController.ticketsByCategory);
router.get('/average-attention-time', reportController.averageAttentionTime);
router.get('/sla-compliance', reportController.slaCompliance);

export default router;
