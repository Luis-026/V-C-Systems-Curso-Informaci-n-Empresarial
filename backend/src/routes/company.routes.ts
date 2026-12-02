import { Router } from 'express';
import { RoleName } from '@prisma/client';
import * as companyController from '../controllers/company.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createCompanySchema, toggleStatusSchema, updateCompanySchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, authorize(RoleName.SUPERVISOR));

router.get('/', companyController.list);
router.post('/', validateBody(createCompanySchema), companyController.create);
router.put('/:id', validateBody(updateCompanySchema), companyController.update);
router.patch('/:id/status', validateBody(toggleStatusSchema), companyController.toggleStatus);

export default router;
