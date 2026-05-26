// SPDX-License-Identifier: MIT
//
// Structured logging via pino. Pretty output in development; JSON in prod.
// pino 기반 구조적 로깅. 개발 환경은 pretty, 운영은 JSON.

import pino from "pino";
import { config } from "./config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  transport:
    config.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            ignore: "pid,hostname",
            translateTime: "SYS:HH:MM:ss",
          },
        }
      : undefined,
});
