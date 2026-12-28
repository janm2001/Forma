import {
  type Block,
  type BlockEdit,
  type Blocks,
  paceRaceSchema,
  plannedRaceSchema,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { PrismaClient, TrainingBlock } from "../../../generated/prisma/client";
import { bestTimes } from "../../activities/races/best-times";
import { raceAt } from "../../activities/races/races";
import { include, type Row, segments, summarize } from "../../activities/runs/summary";
import { Database } from "../../database/database";
import type { FinishedRun } from "../../planning/analysis/intensity";
import { usualStart } from "../blocks/block-dates";
import { blockDifferences } from "../blocks/block-differences";
import { blockNumbers } from "../blocks/block-numbers";
import { blockWeeks } from "../blocks/block-weeks";
import { predictShape } from "../shape/predict-shape";
import { testShape } from "../shape/shape-test";

const dateOf = (date: Date) => date.toISOString().slice(0, 10);
const toRun = (row: Row): FinishedRun => ({ activity: summarize(row), segments: segments(row) });

const stale = () =>
  new ConflictException({
    code: "staleBlock",
    message: "This block changed since you opened it. Reload it before saving.",
  });
function takenRace(error: unknown) {
  // P2002 reports a value that has to be unique.
  if (error instanceof Error && "code" in error && error.code === "P2002")
    return new ConflictException({
      code: "takenRace",
      message: "Another block already has this race.",
    });
  return error;
}

function toBlock(row: TrainingBlock, runs: FinishedRun[]): Omit<Block, "comparison" | "shape"> {
  const { id, revision, name, timeS, activityId, conclusion } = row;
  const race = plannedRaceSchema.parse(row.race);
  const dates = { startsOn: dateOf(row.startsOn), raceOn: dateOf(row.raceOn) };
  const own = runs.filter(
    ({ activity: { localDate } }) => localDate >= dates.startsOn && localDate <= dates.raceOn,
  );
  const activities = own.map(({ activity }) => activity);
  const weeks = blockWeeks(dates, activities);
  return {
    id,
    revision,
    name,
    race,
    ...dates,
    timeS,
    activityId,
    conclusion,
    weeks,
    runsFrom: activities[0]?.localDate ?? null,
    numbers: blockNumbers({ ...dates, race, timeS }, weeks, own),
  };
}

@Injectable()
export class BlocksService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** Every block with its numbers, and the races that are in no block yet. */
  read(): Promise<Blocks> {
    return this.database.run(async (db) => {
      const rows = await db.trainingBlock.findMany({ orderBy: { raceOn: "desc" } });
      const [runs, races, timesS, hard] = await Promise.all([
        rows.length
          ? db.importedActivity.findMany({
              where: {
                OR: rows.map(({ startsOn, raceOn }) => ({
                  localDate: { gte: startsOn, lte: raceOn },
                })),
              },
              include,
              orderBy: { startedAt: "asc" },
            })
          : [],
        this.openRaces(db, rows),
        bestTimes(db),
        // A prediction can need workouts from before the block.
        db.importedActivity.findMany({
          where: { intent: { in: ["race", "threshold", ...paceRaceSchema.options] } },
          include,
          orderBy: { startedAt: "asc" },
        }),
      ]);
      const evidence = hard.map(summarize);
      const shapeTest = Object.keys(timesS).length ? testShape(evidence, timesS) : null;
      const finished = runs.map(toRun);
      const blocks = rows.map((row) => toBlock(row, finished));
      return {
        races,
        shapeTest,
        blocks: blocks.map((block, i) => {
          const before = blocks.slice(i + 1).find(({ numbers }) => numbers);
          return {
            ...block,
            shape: shapeTest && predictShape(evidence, timesS, block),
            comparison:
              block.numbers && before?.numbers
                ? {
                    name: before.name,
                    differences: blockDifferences(
                      block.numbers,
                      before.numbers,
                      block.race === before.race,
                    ),
                  }
                : null,
          };
        }),
      };
    });
  }

  /**
   * Any of these could have been an A race. Only the athlete knows. A race inside a block was a step
   * toward its A race.
   */
  private async openRaces(db: PrismaClient, blocks: TrainingBlock[]): Promise<Blocks["races"]> {
    const runs = await db.importedActivity.findMany({
      where: { intent: "race", block: null },
      orderBy: { startedAt: "desc" },
      select: { id: true, name: true, localDate: true, distanceM: true, timerS: true },
    });
    const raceDates = blocks.map(({ raceOn }) => dateOf(raceOn));
    return runs.flatMap(({ id, name, localDate, distanceM, timerS }) => {
      const race = plannedRaceSchema.nullable().catch(null).parse(raceAt(distanceM));
      const raceOn = dateOf(localDate);
      const isInside = blocks.some(
        (block) => dateOf(block.startsOn) <= raceOn && dateOf(block.raceOn) >= raceOn,
      );
      if (!race || isInside) return [];
      return [
        {
          // Garmin names a run after its place, such as Zagreb Running.
          name: name.replace(/ Running$/, ""),
          race,
          startsOn: usualStart(raceOn, raceDates),
          raceOn,
          timeS: timerS && Math.round(timerS),
          activityId: id,
          conclusion: "",
        },
      ];
    });
  }

  async save(id: string, { revision, startsOn, raceOn, ...edit }: BlockEdit): Promise<Blocks> {
    await this.database.run(async (db) => {
      const data = { ...edit, startsOn: new Date(startsOn), raceOn: new Date(raceOn) };
      const other = await db.trainingBlock.findFirst({
        where: { id: { not: id }, startsOn: { lte: data.raceOn }, raceOn: { gte: data.startsOn } },
        select: { name: true },
      });
      // A run belongs to one block, so its numbers never count twice.
      if (other)
        throw new ConflictException({
          code: "overlappingBlock",
          message: `These dates overlap the block for ${other.name}. Change one of them first.`,
        });
      try {
        const { count } = revision
          ? await db.trainingBlock.updateMany({
              where: { id, revision },
              data: { ...data, revision: { increment: 1 } },
            })
          : await db.trainingBlock.createMany({ data: { id, ...data }, skipDuplicates: true });
        if (!count) throw stale();
      } catch (error) {
        throw takenRace(error);
      }
    });
    return this.read();
  }

  /** Removes the block and its conclusion. The runs stay. */
  async remove(id: string): Promise<Blocks> {
    await this.database.run(async (db) => {
      const { count } = await db.trainingBlock.deleteMany({ where: { id } });
      if (!count)
        throw new NotFoundException({
          code: "missingBlock",
          message: "This block was already deleted.",
        });
    });
    return this.read();
  }
}
