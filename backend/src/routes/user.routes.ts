import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as userController from '../controllers/user.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createUserSchema, toggleStatusSchema, updateUserSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, authorize(RoleName.SUPERVISOR));

router.get('/', userController.list);
router.get('/technicians', userController.listTechnicians);
router.post('/', validateBody(createUserSchema), userController.create);
router.get('/:id', userController.getById);
router.put('/:id', validateBody(updateUserSchema), userController.update);
router.patch('/:id/status', validateBody(toggleStatusSchema), userController.toggleStatus);

export default router;
