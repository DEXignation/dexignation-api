// SPDX-License-Identifier: MIT
//
// Server entry point. Wires up Express middleware, routes, and
// the structured logger.
//
// 서버 엔트리. Express 미들웨어, 라우트, 구조적 로거를 연결.

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";

import { config } from "./lib/config.js";
import { logger } from "./lib/logger.js";
import { resolveRouter } from "./routes/resolve.js";
import { healthRouter } from "./routes/health.js";

const app = express();

// Security headers.
app.use(helmet());

// CORS. Empty CORS_ORIGINS => allow all (dev only).
const corsOrigins = config.CORS_ORIGINS
  ? config.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
  : true;
app.use(cors({ origin: corsOrigins }));

// Body parser. Limit kept small — we only accept tiny JSON.
app.use(express.json({ limit: "32kb" }));

// Per-IP rate limit.
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: config.RATE_LIMIT_PER_MINUTE,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

// Request logging.
app.use(
  pinoHttp({
    logger,
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
  }),
);

// Routes.
app.use(healthRouter);
app.use(resolveRouter);

// 404 fallthrough.
app.use((_req, res) => {
  res.status(404).json({ error: "not_found" });
});

// Boot.
app.listen(config.PORT, () => {
  logger.info(
    {
      port: config.PORT,
      env: config.NODE_ENV,
      chainId: config.CHAIN_ID,
    },
    "dexignation-api listening",
  );
});
