import { HttpException, Injectable, type OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../../config/env";
import { PrismaClient } from "../../generated/prisma/client";
import { storageFailure } from "./failure";

@Injectable()
export class Database implements OnModuleDestroy {
  readonly client = env.DATABASE_URL
    ? new PrismaClient({
        adapter: new PrismaPg({
          connectionString: env.DATABASE_URL,
          connectionTimeoutMillis: 2500,
          max: 4,
        }),
      })
    : null;

  /** Runs a query. Anything unexpected becomes a safe storage message. */
  async run<T>(work: (db: PrismaClient) => Promise<T>) {
    try {
      if (!this.client) throw storageFailure();
      return await work(this.client);
    } catch (error) {
      throw error instanceof HttpException ? error : storageFailure(error);
    }
  }

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }
}
