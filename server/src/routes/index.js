import { Router } from 'express';
import { authRouter } from './auth.js';
import { appointmentsRouter } from './appointments.js';
import { adminRouter } from './admin.js';
import { careRouter } from './care.js';
import { doctorRouter } from './doctors.js';
import { healthRouter } from './health.js';
import { filesRouter } from './files.js';
import { aiRouter } from './ai.js';
import { catalogRouter } from './catalog.js';
import { notificationsRouter } from './notifications.js';
import { patientRouter } from './patients.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/files', filesRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/catalog', catalogRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/', careRouter);
apiRouter.use('/appointments', appointmentsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/patients', patientRouter);
apiRouter.use('/doctors', doctorRouter);