// SPDX-License-Identifier: MIT
//
// Health check route. Returns 200 if the API is responsive and 503 if
// the configured RPC is unreachable.
//
// 헬스 체크. API가 응답 가능하면 200, RPC 도달 불가면 503.

import { Router } from "express";
import { publicClient } from "../lib/chain.js";
import { config } from "../lib/config.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const since = Date.now();
  try {
    const block = await publicClient.getBlockNumber();
    res.json({
      ok: true,
      service: "dexignation-api",
      version: "0.1.0",
      env: config.NODE_ENV,
      chainId: config.CHAIN_ID,
      block: block.toString(),
      latencyMs: Date.now() - since,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(503).json({
      ok: false,
      service: "dexignation-api",
      reason: "rpc_unreachable",
      message,
    });
  }
});
