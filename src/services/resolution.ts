// SPDX-License-Identifier: MIT
//
// Name resolution service. Given a `.dex` name, returns the chain-specific
// addresses recorded in the on-chain resolver.
//
// 이름 해결 서비스. `.dex` 이름을 받아 온체인 리졸버에 기록된 체인별
// 주소를 반환한다.

import { type Address, getAddress, hexToBytes, bytesToHex } from "viem";
import { publicClient, registryAbi, resolverAbi } from "../lib/chain.js";
import { config } from "../lib/config.js";
import { logger } from "../lib/logger.js";
import { namehash, isValidDexName } from "../lib/namehash.js";

// ENSIP-11 coin-type encoding constants.
// ENSIP-11 coin-type 인코딩 상수.
const COIN_TYPE_DEFAULT = 1n << 31n; // 0x80000000

const COIN_TYPES = {
  bitcoin: 0n,
  ethereum: 60n,
  litecoin: 2n,
  bitcoinCash: 145n,
  solana: 501n,
  polygon: COIN_TYPE_DEFAULT | 137n,
  bnbChain: COIN_TYPE_DEFAULT | 56n,
  base: COIN_TYPE_DEFAULT | 8453n,
  arbitrum: COIN_TYPE_DEFAULT | 42161n,
  optimism: COIN_TYPE_DEFAULT | 10n,
  anyEVM: COIN_TYPE_DEFAULT,
} as const;

export type CoinName = keyof typeof COIN_TYPES;

export interface ResolutionResult {
  name: string;
  node: `0x${string}`;
  owner: Address | null;
  expired: boolean;
  addresses: Partial<Record<CoinName, string>>;
}

/**
 * Resolve a `.dex` name into chain-specific addresses.
 * Returns `null` if the name is syntactically invalid or has no owner.
 *
 * `.dex` 이름을 체인별 주소로 해결. 형식이 유효하지 않거나 소유자가
 * 없으면 `null` 반환.
 */
export async function resolve(name: string): Promise<ResolutionResult | null> {
  if (!isValidDexName(name)) {
    logger.debug({ name }, "rejected invalid dex name");
    return null;
  }
  if (!config.REGISTRY_ADDRESS || !config.RESOLVER_ADDRESS) {
    throw new Error(
      "Registry/Resolver addresses not configured. Set REGISTRY_ADDRESS and RESOLVER_ADDRESS.",
    );
  }

  const node = namehash(name);

  // Lookup owner and expiry in the registry.
  // 레지스트리에서 소유자와 만료 조회.
  const [owner, expired] = await Promise.all([
    publicClient.readContract({
      address: getAddress(config.REGISTRY_ADDRESS),
      abi: registryAbi,
      functionName: "owner",
      args: [node],
    }),
    publicClient.readContract({
      address: getAddress(config.REGISTRY_ADDRESS),
      abi: registryAbi,
      functionName: "isExpired",
      args: [node],
    }),
  ]);

  if (owner === "0x0000000000000000000000000000000000000000") {
    return {
      name,
      node,
      owner: null,
      expired: false,
      addresses: {},
    };
  }

  // If the name is expired, return early — resolver reads would revert anyway.
  // 만료된 이름은 즉시 반환 — 리졸버 read는 어차피 revert.
  if (expired) {
    return {
      name,
      node,
      owner: owner as Address,
      expired: true,
      addresses: {},
    };
  }

  // Pull each coin-type address in parallel. Most names will only have a
  // Polygon address set, but the call costs are negligible.
  //
  // 각 coin-type 주소를 병렬 조회. 대부분의 이름은 Polygon 주소만 가지지만
  // 호출 비용은 무시 가능.
  const coinEntries = Object.entries(COIN_TYPES) as Array<[CoinName, bigint]>;
  const reads = await Promise.allSettled(
    coinEntries.map(([, coinType]) =>
      publicClient.readContract({
        address: getAddress(config.RESOLVER_ADDRESS!),
        abi: resolverAbi,
        functionName: "addr",
        args: [node, coinType],
      }),
    ),
  );

  const addresses: Partial<Record<CoinName, string>> = {};
  reads.forEach((read, idx) => {
    if (read.status !== "fulfilled") return;
    const raw = read.value as `0x${string}`;
    if (!raw || raw === "0x" || raw === "0x00") return;

    const [coinName, coinType] = coinEntries[idx]!;
    // EVM coin types → checksum-encoded address.
    // 비EVM은 raw hex 그대로 두어 호출자가 디코드하도록.
    const isEVM = coinType === COIN_TYPE_DEFAULT || (coinType & COIN_TYPE_DEFAULT) === COIN_TYPE_DEFAULT || coinType === 60n;
    if (isEVM && raw.length === 42) {
      try {
        addresses[coinName] = getAddress(raw);
      } catch {
        addresses[coinName] = raw;
      }
    } else {
      addresses[coinName] = raw;
    }
  });

  return {
    name,
    node,
    owner: owner as Address,
    expired: false,
    addresses,
  };
}

/**
 * Reverse-resolve an address to its `.dex` name, if any.
 *
 * 주소에 대응하는 `.dex` 이름을 역방향 해결.
 */
export async function reverseResolve(addr: Address): Promise<string | null> {
  if (!config.RESOLVER_ADDRESS) {
    throw new Error("RESOLVER_ADDRESS not configured");
  }
  // namehash of "{lower-hex-no-0x}.addr.reverse"
  const lowerHex = addr.toLowerCase().slice(2);
  const reverseName = `${lowerHex}.addr.reverse`;
  const node = namehash(reverseName);

  try {
    const name = await publicClient.readContract({
      address: getAddress(config.RESOLVER_ADDRESS),
      abi: resolverAbi,
      functionName: "name",
      args: [node],
    });
    return name && name.length > 0 ? (name as string) : null;
  } catch (err) {
    logger.debug({ err, addr }, "reverse resolution failed");
    return null;
  }
}
