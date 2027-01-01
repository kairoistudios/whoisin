import type { DBAdapter, DBAdapterInstance, Where } from "better-auth";
import { sha256Hex } from "./hash";

function isSessionModel(model: string): boolean {
  return model === "session" || model === "sessions";
}

async function hashTokenValue(value: Where["value"]): Promise<Where["value"]> {
  if (typeof value === "string") {
    return sha256Hex(value);
  }
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return Promise.all(value.map((item) => sha256Hex(item)));
  }
  return value;
}

async function hashSessionWhere(where: Where[] | undefined): Promise<{
  where: Where[] | undefined;
  plaintextByHash: Map<string, string>;
}> {
  const plaintextByHash = new Map<string, string>();
  if (!where) {
    return { where, plaintextByHash };
  }
  const hashed: Where[] = [];
  for (const clause of where) {
    if (clause.field !== "token") {
      hashed.push(clause);
      continue;
    }
    if (typeof clause.value === "string") {
      const digest = await sha256Hex(clause.value);
      plaintextByHash.set(digest, clause.value);
      hashed.push({ ...clause, value: digest });
      continue;
    }
    if (
      Array.isArray(clause.value) &&
      clause.value.every((item) => typeof item === "string")
    ) {
      const next: string[] = [];
      for (const token of clause.value) {
        const digest = await sha256Hex(token);
        plaintextByHash.set(digest, token);
        next.push(digest);
      }
      hashed.push({ ...clause, value: next });
      continue;
    }
    hashed.push({ ...clause, value: await hashTokenValue(clause.value) });
  }
  return { where: hashed, plaintextByHash };
}

function restoreSessionToken<T>(
  row: T,
  plaintextByHash: Map<string, string>,
  fallbackPlaintext?: string,
): T {
  if (!row || typeof row !== "object") {
    return row;
  }
  const record = row as Record<string, unknown>;
  if (typeof record.token !== "string") {
    return row;
  }
  const restored =
    plaintextByHash.get(record.token) ??
    (fallbackPlaintext && record.token !== fallbackPlaintext
      ? fallbackPlaintext
      : undefined);
  if (!restored) {
    return row;
  }
  return { ...record, token: restored } as T;
}

async function hashSessionData<T extends Record<string, unknown>>(
  data: T,
): Promise<{ data: T; plaintext?: string }> {
  if (typeof data.token !== "string") {
    return { data };
  }
  return {
    data: { ...data, token: await sha256Hex(data.token) },
    plaintext: data.token,
  };
}

function wrapAdapter(adapter: DBAdapter): DBAdapter {
  return {
    ...adapter,
    create: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.create(input);
      }
      const hashed = await hashSessionData(
        input.data as Record<string, unknown>,
      );
      const created = await adapter.create({
        ...input,
        data: hashed.data,
      });
      return restoreSessionToken(created, new Map(), hashed.plaintext) as typeof created;
    },
    findOne: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.findOne(input);
      }
      const hashed = await hashSessionWhere(input.where);
      const found = await adapter.findOne({ ...input, where: hashed.where ?? [] });
      return restoreSessionToken(found, hashed.plaintextByHash) as typeof found;
    },
    findMany: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.findMany(input);
      }
      const hashed = await hashSessionWhere(input.where);
      const rows = await adapter.findMany({ ...input, where: hashed.where });
      return rows.map((row) =>
        restoreSessionToken(row, hashed.plaintextByHash),
      ) as typeof rows;
    },
    update: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.update(input);
      }
      const hashedWhere = await hashSessionWhere(input.where);
      const hashedUpdate = await hashSessionData(
        (input.update ?? {}) as Record<string, unknown>,
      );
      const updated = await adapter.update({
        ...input,
        where: hashedWhere.where ?? [],
        update: hashedUpdate.data,
      });
      return restoreSessionToken(
        updated,
        hashedWhere.plaintextByHash,
        hashedUpdate.plaintext,
      ) as typeof updated;
    },
    updateMany: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.updateMany(input);
      }
      const hashedWhere = await hashSessionWhere(input.where);
      const hashedUpdate = await hashSessionData(
        (input.update ?? {}) as Record<string, unknown>,
      );
      return adapter.updateMany({
        ...input,
        where: hashedWhere.where ?? [],
        update: hashedUpdate.data,
      });
    },
    delete: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.delete(input);
      }
      const hashed = await hashSessionWhere(input.where);
      return adapter.delete({ ...input, where: hashed.where ?? [] });
    },
    deleteMany: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.deleteMany(input);
      }
      const hashed = await hashSessionWhere(input.where);
      return adapter.deleteMany({ ...input, where: hashed.where ?? [] });
    },
    consumeOne: async (input) => {
      if (!isSessionModel(input.model)) {
        return adapter.consumeOne(input);
      }
      const hashed = await hashSessionWhere(input.where);
      const consumed = await adapter.consumeOne({
        ...input,
        where: hashed.where ?? [],
      });
      return restoreSessionToken(consumed, hashed.plaintextByHash) as typeof consumed;
    },
    transaction: async (callback) =>
      adapter.transaction(async (trx) => callback(wrapAdapter(trx as DBAdapter))),
  } as DBAdapter;
}

/**
 * Better Auth 1.7 stores session tokens in recoverable form. Hash them at rest
 * and restore the cookie token on read so lookup and refresh keep working.
 */
export function hashedSessionAdapter(
  factory: DBAdapterInstance,
): DBAdapterInstance {
  return (options) => wrapAdapter(factory(options));
}
