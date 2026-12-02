import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as categoryController from '../controllers/category.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createCategorySchema, toggleStatusSchema, updateCategorySchema } from '../validators/schemas';

const router = Router();

router.use(authenticate);

// Todos los usuarios autenticados pueden consultar categorías (para filtros y registro de tickets)
router.get('/', categoryController.list);

// Solo el Supervisor puede crear, modificar o activar/desactivar categorías
router.post('/', authorize(RoleName.SUPERVISOR), validateBody(createCategorySchema), categoryController.create);
router.put('/:id', authorize(RoleName.SUPERVISOR), validateBody(updateCategorySchema), categoryController.update);
router.patch(
  '/:id/status',
  authorize(RoleName.SUPERVISOR),
  validateBody(toggleStatusSchema),
  categoryController.toggleStatus
);

export default router;
