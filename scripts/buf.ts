import { $ } from "bun";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const args = Bun.argv.slice(2);

await $`docker buildx bake -f scripts/docker-bake.hcl --load buf`.cwd(root);
await $`docker run --rm -v ${root}:/workspace tampin-buf ${args.length ? args : ["generate"]}`;
