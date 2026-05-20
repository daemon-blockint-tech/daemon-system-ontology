import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ResponseContract } from "../contracts/response-contract.js";

const memory = new Map<string, ResponseContract>();

function snapshotKey(tenantId: string, taskId: string): string {
  return `${tenantId}:${taskId}`;
}

export function saveTaskSnapshot(contract: ResponseContract): void {
  memory.set(snapshotKey(contract.tenantId, contract.taskId), contract);
}

export function getTaskSnapshot(
  tenantId: string,
  taskId: string,
): ResponseContract | undefined {
  return memory.get(snapshotKey(tenantId, taskId));
}

export async function saveTaskSnapshotFile(
  contract: ResponseContract,
  dir?: string,
): Promise<string> {
  const root =
    dir ?? process.env.BLOCKINT_SNAPSHOT_DIR ?? join(process.cwd(), ".blockint-snapshots");
  await mkdir(root, { recursive: true });
  const path = join(root, `${contract.tenantId}-${contract.taskId}.json`);
  await writeFile(path, JSON.stringify(contract, null, 2), "utf8");
  return path;
}

export async function loadTaskSnapshotFile(
  path: string,
): Promise<ResponseContract | undefined> {
  try {
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as ResponseContract;
  } catch {
    return undefined;
  }
}

export function clearTaskSnapshots(): void {
  memory.clear();
}
