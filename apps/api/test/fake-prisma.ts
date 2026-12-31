import type { PrismaService } from "../src/prisma/prisma.service";

/**
 * In-memory stand-in for the slice of PrismaClient the services use. Rows are
 * plain objects; compound unique keys are matched field by field.
 */

type Row = Record<string, unknown> & { id: string };

let nextId = 1;

function matches(row: Row, where: Record<string, unknown>): boolean {
  return Object.entries(where).every(([key, value]) => {
    if (value && typeof value === "object" && !(value instanceof Date)) {
      // Compound unique input, e.g. { learnerId_lessonId: { learnerId, lessonId } }.
      return matches(row, value as Record<string, unknown>);
    }
    return row[key] === value;
  });
}

class Table {
  rows: Row[] = [];

  constructor(private readonly defaults: () => Record<string, unknown> = () => ({})) {}

  async findUnique({ where }: { where: Record<string, unknown> }) {
    return this.rows.find((row) => matches(row, where)) ?? null;
  }

  async findMany({ where = {} }: { where?: Record<string, unknown> } = {}) {
    return this.rows.filter((row) => matches(row, where));
  }

  async create({ data }: { data: Record<string, unknown> }) {
    const row = { ...this.defaults(), ...data, id: `row-${nextId++}` } as Row;
    this.rows.push(row);
    return row;
  }

  async update({ data, where }: { data: Record<string, unknown>; where: Record<string, unknown> }) {
    const row = this.rows.find((candidate) => matches(candidate, where));
    if (!row) {
      throw new Error("Record to update not found");
    }
    Object.assign(row, data);
    return row;
  }

  async upsert({
    create,
    update,
    where,
  }: {
    create: Record<string, unknown>;
    update: Record<string, unknown>;
    where: Record<string, unknown>;
  }) {
    const existing = this.rows.find((row) => matches(row, where));
    return existing ? Object.assign(existing, update) : this.create({ data: create });
  }
}

export function createFakePrisma() {
  const now = () => ({ createdAt: new Date(), updatedAt: new Date() });

  const fake = {
    $transaction: (operations: Promise<unknown>[]) => Promise.all(operations),
    achievement: new Table(() => ({ unlockedAt: new Date() })),
    challengeCompletion: new Table(() => ({ solvedAt: new Date() })),
    lessonProgress: new Table(now),
    quizAttempt: new Table(now),
    reviewItem: new Table(() => ({ lastSeenAt: new Date() })),
    tutorProgress: new Table(now),
    xPEvent: new Table(now),
  };

  return { fake, prisma: fake as unknown as PrismaService };
}
