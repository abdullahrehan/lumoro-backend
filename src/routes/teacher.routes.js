import { Router } from 'express';
import { validateQuery } from '../middlewares/validate.middleware.js';
import { searchTeachersSchema } from '../validators/teacher.validator.js';
import { listTeachers, getTeacher } from '../controllers/teacher.controller.js';

const router = Router();

router.get('/', validateQuery(searchTeachersSchema), listTeachers);
router.get('/:id', getTeacher);

export default router;
