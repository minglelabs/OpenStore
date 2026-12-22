import { prisma } from "../src/lib/prisma";
import { installLogGuard } from "./log-guard";

installLogGuard(prisma)
  .then(() => console.log("The transparency log is now append-only."))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
