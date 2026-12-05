import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { pinoHttp } from 'pino-http'

import { env, corsOrigins } from './config/env.js'
import { createCorsOptions, hasDeployableOrigin } from './config/cors.js'
import { logger } from './config/logger.js'
import { healthRouter } from './routes/health.js'
import { authRouter } from './routes/auth.js'
import { usersRouter } from './routes/users.js'
import { tasksRouter } from './routes/tasks.js'
import { plannerRouter } from './routes/planner.js'
import { goalsRouter } from './routes/goals.js'
import { eventsRouter } from './routes/events.js'
import { habitsRouter } from './routes/habits.js'
import { dashboardRouter } from './routes/dashboard.js'
import { memoryRouter } from './routes/memory.js'
import { coachRouter } from './routes/coach.js'
import { reflectionsRouter } from './routes/reflections.js'
import { notesRouter } from './routes/notes.js'
import { searchRouter, aiSearchRouter } from './routes/search.js'
import { reviewsRouter } from './routes/reviews.js'
import { analyticsRouter } from './routes/analytics.js'
import { financeRouter } from './routes/finance.js'
import { notificationsRouter } from './routes/notifications.js'
import { remindersRouter } from './routes/reminders.js'
import { focusRouter } from './routes/focus.js'
import { healthLogsRouter } from './routes/healthLogs.js'
import { studyRouter } from './routes/study.js'
import { careerRouter } from './routes/career.js'
import { businessRouter } from './routes/business.js'
import { automationsRouter } from './routes/automations.js'
import { recommendationsRouter } from './routes/recommendations.js'
import { voiceRouter } from './routes/voice.js'
import { gamificationRouter } from './routes/gamification.js'
import { communityRouter } from './routes/community.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { startReminderScheduler } from './services/reminderScheduler.js'

export const app = express()

// Exactly one proxy hop (Traefik, managed by Coolify) sits in front of this app.
// Without this, Express reads the socket address instead of X-Forwarded-For, so
// every request appears to come from the Docker gateway: the rate limiter below
// becomes one shared bucket for the whole user base, one person's failed logins
// lock out everyone else, and pino records the wrong client IP.
// Keep this as 1. `true` trusts the entire X-Forwarded-For chain, which lets any
// client spoof its own address and turns a broken limiter into a bypassable one.
app.set('trust proxy', 1)

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === '/health' || req.url === '/v1/health',
    },
  }),
)
app.use(helmet())
app.use(cors(createCorsOptions()))
app.use(express.json())
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
)

// Infra-level health check (not versioned — used by load balancers/Coolify)
app.use('/health', healthRouter)

// Versioned API surface. Feature routers (tasks, goals, habits, ai, ...)
// mount here as they're built — see docs/.../03-Architecture/API.md
const v1 = express.Router()
v1.use('/health', healthRouter)
v1.use('/auth', authRouter)
v1.use('/users', usersRouter)
v1.use('/tasks', tasksRouter)
v1.use('/planner', plannerRouter)
v1.use('/goals', goalsRouter)
v1.use('/events', eventsRouter)
v1.use('/habits', habitsRouter)
v1.use('/dashboard', dashboardRouter)
v1.use('/memory', memoryRouter)
v1.use('/ai/coach', coachRouter)
v1.use('/reflections', reflectionsRouter)
v1.use('/notes', notesRouter)
v1.use('/search', searchRouter)
v1.use('/ai/search', aiSearchRouter)
v1.use('/reviews', reviewsRouter)
v1.use('/analytics', analyticsRouter)
v1.use('/finance', financeRouter)
v1.use('/notifications', notificationsRouter)
v1.use('/reminders', remindersRouter)
v1.use('/focus', focusRouter)
v1.use('/health-metrics', healthLogsRouter)
v1.use('/study', studyRouter)
v1.use('/career', careerRouter)
v1.use('/business', businessRouter)
v1.use('/automations', automationsRouter)
v1.use('/recommendations', recommendationsRouter)
v1.use('/voice', voiceRouter)
v1.use('/gamification', gamificationRouter)
v1.use('/community', communityRouter)
app.use('/v1', v1)

app.use(notFoundHandler)
app.use(errorHandler)

if (process.env.NODE_ENV !== 'test') {
  // AI provider key check. AI is a layer, not the base (see AI Architecture.md), so a
  // missing key only degrades AI features locally — but in production it's a
  // misconfiguration, so fail fast rather than silently ship an app with AI switched off.
  if (!env.GEMINI_API_KEY) {
    if (env.NODE_ENV === 'production') {
      logger.fatal('GEMINI_API_KEY is not set — refusing to start in production')
      process.exit(1)
    }
    logger.warn('GEMINI_API_KEY is not set — AI features will be unavailable')
  }

  // Log the effective allowlist on every boot. A CORS mismatch is otherwise
  // invisible from both ends: the browser reports only a missing header, and
  // the server says nothing at all about what it was configured to accept.
  logger.info({ corsOrigins }, 'CORS allowlist loaded')

  // CORS_ORIGIN falls back to the Vite dev server. If that is all the allowlist
  // holds in production, the variable was never set, and no browser on the real
  // domain can call this API — the same class of misconfiguration as a missing
  // AI key above, so fail the same way. A deploy that crash-loops is visible in
  // seconds; an API that answers every browser with a missing header is not.
  // A localhost entry alongside a real origin is fine and left alone, since
  // that is how a local frontend is pointed at a deployed API.
  if (env.NODE_ENV === 'production' && !hasDeployableOrigin()) {
    logger.fatal(
      { corsOrigins },
      'CORS_ORIGIN holds no deployable origin — set it to the site domain, e.g. https://hagid.app. Refusing to start in production',
    )
    process.exit(1)
  }

  app.listen(env.PORT, () => {
    logger.info(`Life OS API listening on http://localhost:${env.PORT}`)
  })
  startReminderScheduler()
}
