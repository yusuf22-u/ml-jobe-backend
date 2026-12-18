import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  listEmployees, getEmployee, createEmployee, updateEmployee,
  deactivateEmployee, resetPassword, listColleagues,
} from '../controllers/employeeController.js';

const router = Router();
router.use(authenticate);

router.get('/colleagues', listColleagues);   // must stay ABOVE '/:id'

router.get('/', requireRole('HR_ADMIN', 'SUPERVISOR', 'PLANT_MANAGER'), listEmployees);
router.get('/:id', requireRole('HR_ADMIN', 'SUPERVISOR', 'PLANT_MANAGER'), getEmployee);

router.post('/', requireRole('HR_ADMIN'), createEmployee);
router.put('/:id/password', requireRole('HR_ADMIN'), resetPassword);
router.put('/:id', requireRole('HR_ADMIN'), updateEmployee);
router.delete('/:id', requireRole('HR_ADMIN'), deactivateEmployee);

export default router;