import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../../config";
import { PrismaClient } from "../../generated/prisma/client";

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

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }
}
