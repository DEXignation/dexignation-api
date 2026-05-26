// SPDX-License-Identifier: MIT
//
// Runtime configuration loaded from environment variables, validated by Zod.
// Fails fast at boot if anything required is missing or malformed.
//
// 환경 변수 기반 런타임 설정. Zod로 검증. 필수값 누락이나 형식 오류면
// 부팅 단계에서 즉시 실패한다.

import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  // RPC endpoint for the resolver. Polygon mainnet by default.
  // 리졸버용 RPC 엔드포인트. 기본값은 Polygon 메인넷.
  RPC_URL: z.string().url().default("https://polygon-rpc.com"),
  CHAIN_ID: z.coerce.number().int().positive().default(137),

  // Deployed contract addresses. Resolver and Registry are sufficient for
  // read-only lookups. Set after `npm run deploy:*` in dexignation-contracts.
  // 배포된 컨트랙트 주소. 읽기 전용 조회는 Resolver/Registry만으로 충분.
  REGISTRY_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "must be a 0x-prefixed 20-byte address")
    .optional(),
  RESOLVER_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "must be a 0x-prefixed 20-byte address")
    .optional(),

  // Database. SQLite default works out of the box for local dev.
  // 데이터베이스. 로컬 개발은 SQLite 기본값으로 즉시 동작.
  DATABASE_URL: z.string().default("file:./dev.db"),

  // CORS allow-list (comma-separated origins). Empty = allow all (dev only).
  // CORS 허용 origin (쉼표 구분). 빈 값이면 전부 허용 (개발 한정).
  CORS_ORIGINS: z.string().default(""),

  // Rate limit: requests per minute per IP.
  // IP당 분당 요청 한도.
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
});

/**
 * Parsed and validated configuration object.
 * 검증된 설정 객체.
 */
export const config = (() => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error("❌ Invalid environment configuration:");
    console.error(result.error.format());
    process.exit(1);
  }
  return result.data;
})();

export type Config = typeof config;
