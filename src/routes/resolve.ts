// SPDX-License-Identifier: MIT
//
// HTTP routes for name resolution.
// 이름 해결 HTTP 라우트.

import { Router, type Request, type Response } from "express";
import { isAddress, type Address } from "viem";
import { resolve, reverseResolve } from "../services/resolution.js";
import { isValidDexName } from "../lib/namehash.js";

export const resolveRouter = Router();

/**
 * GET /resolve/:name
 *
 * Resolve a `.dex` name to chain-specific addresses.
 * `.dex` 이름을 체인별 주소로 해결.
 */
resolveRouter.get("/resolve/:name", async (req: Request, res: Response) => {
  const { name } = req.params;
  if (!isValidDexName(name)) {
    return res.status(400).json({
      error: "invalid_name",
      message: "Name must be a syntactically valid .dex name (3+ chars).",
    });
  }

  try {
    const result = await resolve(name);
    if (!result) {
      return res.status(404).json({ error: "not_found" });
    }
    if (!result.owner) {
      return res.status(404).json({ error: "unregistered", node: result.node });
    }
    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: "resolution_error", message });
  }
});

/**
 * GET /reverse/:address
 *
 * Reverse-resolve an EVM address to its `.dex` name.
 * 주소를 `.dex` 이름으로 역방향 해결.
 */
resolveRouter.get("/reverse/:address", async (req: Request, res: Response) => {
  const { address } = req.params;
  if (!isAddress(address)) {
    return res.status(400).json({
      error: "invalid_address",
      message: "Address must be a 0x-prefixed 20-byte EVM address.",
    });
  }

  try {
    const name = await reverseResolve(address as Address);
    if (!name) {
      return res.status(404).json({ error: "no_reverse_name", address });
    }
    return res.json({ address, name });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: "reverse_error", message });
  }
});
