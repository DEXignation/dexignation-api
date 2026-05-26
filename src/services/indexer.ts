// SPDX-License-Identifier: MIT
//
// On-chain event indexer. Polls the controller and registrar for
// NameRegistered / NameRenewed / Transfer / AddrChanged events and writes
// them to the local database via Prisma.
//
// Run as a separate process: `npm run indexer`.
//
// 온체인 이벤트 인덱서. 컨트롤러와 Registrar의 NameRegistered / NameRenewed
// / Transfer / AddrChanged 이벤트를 폴링하여 Prisma로 DB에 기록한다.
// 별도 프로세스로 실행: `npm run indexer`.

import { PrismaClient } from "@prisma/client";
import { publicClient } from "../lib/chain.js";
import { config } from "../lib/config.js";
import { logger } from "../lib/logger.js";

const prisma = new PrismaClient();

const POLL_INTERVAL_MS = 12_000;
const BATCH_SIZE = 1_000n; // blocks per poll

async function getCheckpoint(): Promise<bigint> {
  const row = await prisma.indexerCheckpoint.findUnique({ where: { id: 1 } });
  if (row) return BigInt(row.blockNumber);

  // Bootstrap to current tip if first run.
  const tip = await publicClient.getBlockNumber();
  await prisma.indexerCheckpoint.create({
    data: { id: 1, blockNumber: tip },
  });
  return tip;
}

async function setCheckpoint(block: bigint): Promise<void> {
  await prisma.indexerCheckpoint.update({
    where: { id: 1 },
    data: { blockNumber: block },
  });
}

async function tick(): Promise<void> {
  const from = await getCheckpoint();
  const tip = await publicClient.getBlockNumber();

  if (from >= tip) return;

  const to = from + BATCH_SIZE < tip ? from + BATCH_SIZE : tip;
  logger.info({ from: from.toString(), to: to.toString() }, "indexer scan");

  // TODO: hook up actual event readers once contract addresses are configured.
  // Skeleton only — implementing the full ingestion path is the next step.
  //
  // TODO: 컨트랙트 주소가 설정되면 실제 이벤트 reader 연결. 본 파일은
  // 스캐폴딩이며, 전체 ingestion 경로 구현이 다음 단계.

  await setCheckpoint(to);
}

async function main() {
  if (!config.REGISTRY_ADDRESS || !config.RESOLVER_ADDRESS) {
    logger.warn(
      "REGISTRY_ADDRESS / RESOLVER_ADDRESS not configured. Indexer will idle.",
    );
  }
  logger.info("indexer started");
  while (true) {
    try {
      await tick();
    } catch (err) {
      logger.error({ err }, "indexer tick failed");
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

main().catch((err) => {
  logger.fatal({ err }, "indexer crashed");
  process.exit(1);
});
