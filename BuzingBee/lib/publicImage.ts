import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * The path if that file is in public/, otherwise null, so a page can keep its old look until
 * the picture is added. Server components on static pages only: it is checked at build time.
 */
export const publicImage = (path: string) => (existsSync(join(process.cwd(), "public", path)) ? path : null);
