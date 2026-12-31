import { Router } from 'express';
import * as wpCtrl from '../controllers/workoutPlanController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR, ROLES.STUDENT, ROLES.PARENT), wpCtrl.listWorkoutPlans);
router.post('/', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), wpCtrl.createWorkoutPlan);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), wpCtrl.updateWorkoutPlan);
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), wpCtrl.deleteWorkoutPlan);

export default router;
