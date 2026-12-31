import { Router } from 'express';
import * as practiceCtrl from '../controllers/practiceController.js';
import { authenticate, authorize, requireStudentAccess } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { practiceProgressSchema } from '../validators/schemas.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(authenticate);

router.get('/meta', practiceCtrl.getPracticeMetadata);
router.get('/all', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.listAllPractice);

// Sparring fixtures
router.get('/fixtures', practiceCtrl.listFixtures);
router.post('/fixtures', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.createFixture);
router.put('/fixtures/:id/match', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.updateFixtureMatch);
router.delete('/fixtures/:id', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.deleteFixture);

// Poomsae / General practice records
router.post('/', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), validate(practiceProgressSchema), requireStudentAccess('studentId'), practiceCtrl.createPracticeRecord);
router.get('/:studentId/summary', requireStudentAccess('studentId'), practiceCtrl.getPracticeSummary);
router.get('/:studentId', requireStudentAccess('studentId'), practiceCtrl.listStudentPractice);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.updatePracticeRecord);
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.INSTRUCTOR), practiceCtrl.deletePracticeRecord);

export default router;
