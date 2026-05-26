// SPDX-License-Identifier: MIT
//
// EIP-137 namehash implementation that matches `DXNamehash.sol`.
// We use viem's `namehash` directly since it is the canonical implementation.
//
// EIP-137 namehash. `DXNamehash.sol`과 동일한 결과를 낸다.
// viem의 `namehash`가 정규 구현이므로 그대로 사용.

import { namehash as viemNamehash } from "viem/ens";

/**
 * Compute the EIP-137 namehash for a dotted name like "alice.dex".
 *
 * EIP-137 namehash 계산 ("alice.dex" 같은 점 구분 이름).
 */
export function namehash(name: string): `0x${string}` {
  return viemNamehash(name);
}

/**
 * Validate the shape of a `.dex` name without hitting the chain.
 * Returns `true` for syntactically valid names.
 *
 * 체인 호출 없이 `.dex` 이름의 형식을 검증. 문법적으로 유효하면 `true`.
 */
export function isValidDexName(name: string): boolean {
  if (typeof name !== "string") return false;
  const lower = name.toLowerCase();
  if (!lower.endsWith(".dex")) return false;
  const label = lower.slice(0, -4);
  if (label.length < 3) return false;
  if (label.includes(".")) return false; // No nested 2LDs for now.
  // No leading/trailing hyphens (DNS convention).
  if (label.startsWith("-") || label.endsWith("-")) return false;
  return true;
}
