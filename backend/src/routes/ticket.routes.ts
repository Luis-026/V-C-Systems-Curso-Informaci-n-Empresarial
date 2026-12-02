import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as ticketController from '../controllers/ticket.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { uploadAttachment } from '../middlewares/upload.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  assignTicketSchema,
  createCommentSchema,
  createTicketSchema,
  updateTicketSchema,
  updateTicketStatusSchema,
} from '../validators/schemas';

const router = Router();

router.use(authenticate);

// Rutas específicas antes de /:id
router.get('/my-tickets', authorize(RoleName.CLIENT), ticketController.listMyTickets);
router.get('/assigned', authorize(RoleName.TECHNICIAN), ticketController.listAssigned);

// Supervisor consulta todos los tickets; Client registra tickets
router.get('/', authorize(RoleName.SUPERVISOR), ticketController.listAll);
router.post(
  '/',
  authorize(RoleName.CLIENT),
  uploadAttachment.single('attachment'),
  validateBody(createTicketSchema),
  ticketController.create
);

router.get('/:id', ticketController.getById);
router.put('/:id', validateBody(updateTicketSchema), ticketController.update);
router.patch(
  '/:id/assign',
  authorize(RoleName.SUPERVISOR),
  validateBody(assignTicketSchema),
  ticketController.assign
);
router.patch(
  '/:id/status',
  authorize(RoleName.TECHNICIAN, RoleName.SUPERVISOR),
  validateBody(updateTicketStatusSchema),
  ticketController.updateStatus
);

router.get('/:id/history', ticketController.getHistory);
router.post('/:id/comments', validateBody(createCommentSchema), ticketController.addComment);

export default router;
