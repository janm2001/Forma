import { ServiceUnavailableException } from "@nestjs/common";

export function storageFailure(error?: unknown) {
  // P2021 and P2022 report a table or column that does not exist yet.
  const pending =
    error instanceof Error && "code" in error && /^P202[12]$/.test(String(error.code));
  return new ServiceUnavailableException(
    pending
      ? {
          code: "migrationPending",
          message: "The run library needs a database update. Run npm run migrate -w api.",
        }
      : {
          code: "databaseUnavailable",
          message: "Run storage unavailable. Start the local database and try again.",
        },
  );
}
