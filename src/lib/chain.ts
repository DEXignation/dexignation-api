// SPDX-License-Identifier: MIT
//
// viem public client + minimal ABIs for read-only resolution.
// Re-exports `publicClient` used by the resolution service.
//
// viem public 클라이언트 + 읽기 전용 해결에 필요한 최소 ABI.

import { createPublicClient, http, defineChain } from "viem";
import { config } from "./config.js";

// Polygon mainnet is built into viem (`polygon` chain), but defining
// explicitly lets us also support Amoy and local hardhat in one place.
//
// Polygon 메인넷은 viem 내장(`polygon`)이지만, 명시적으로 정의하면 Amoy와
// 로컬 hardhat까지 한 곳에서 다룰 수 있다.
const dxChain = defineChain({
  id: config.CHAIN_ID,
  name: chainNameFor(config.CHAIN_ID),
  nativeCurrency: {
    name: "POL",
    symbol: "POL",
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [config.RPC_URL] },
  },
});

export const publicClient = createPublicClient({
  chain: dxChain,
  transport: http(config.RPC_URL),
});

function chainNameFor(id: number): string {
  switch (id) {
    case 137:
      return "Polygon Mainnet";
    case 80002:
      return "Polygon Amoy";
    case 31337:
      return "Hardhat Local";
    default:
      return `Chain ${id}`;
  }
}

// ── ABIs (minimal, read-only) ────────────────────────────────────────────────

export const registryAbi = [
  {
    type: "function",
    name: "owner",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "resolver",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "isExpired",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export const resolverAbi = [
  {
    type: "function",
    name: "addr",
    stateMutability: "view",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "coinType", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bytes" }],
  },
  {
    type: "function",
    name: "hasAddr",
    stateMutability: "view",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "coinType", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "name",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "string" }],
  },
] as const;
