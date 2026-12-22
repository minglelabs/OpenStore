import { prisma } from "../src/lib/prisma";
import { installLogGuard, lockTables } from "./log-guard";

installLogGuard(prisma)
  .then(() => lockTables(prisma))
  .then(() => console.log("The transparency log is append-only and tables are locked to the owner."))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
