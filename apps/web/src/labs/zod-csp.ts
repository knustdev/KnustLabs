// The CSP has no 'unsafe-eval': stop zod from probing `new Function`, which logs a violation.
// The probe runs while schemas are built, so import this before any module that declares them.
import { z } from 'zod';

z.config({ jitless: true });
