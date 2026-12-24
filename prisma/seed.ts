import { seedExpandedDemo } from "../scripts/seed-expanded-demo";

async function main() {
  await seedExpandedDemo();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
