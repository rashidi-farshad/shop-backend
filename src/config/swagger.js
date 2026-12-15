import swaggerUi from "swagger-ui-express";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const currentFile = fileURLToPath(import.meta.url);
const docsPath = new URL("../../docs/openapi.yaml", import.meta.url);

const fileContent = await readFile(docsPath, "utf8");
const swaggerDocument = YAML.parse(fileContent);

export { swaggerUi, swaggerDocument };
