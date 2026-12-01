import { createJiti } from 'jiti';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(process.cwd());

jiti(path.resolve(__dirname, 'text-normalizer.test.ts'));
jiti(path.resolve(__dirname, 'segment-hover.test.ts'));
jiti(path.resolve(__dirname, 'line-rects.test.ts'));
jiti(path.resolve(__dirname, 'pdf-normalizer.test.ts'));
jiti(path.resolve(__dirname, 'block-breaks.test.ts'));
jiti(path.resolve(__dirname, 'word-map.test.ts'));
jiti(path.resolve(__dirname, 'word-timing.test.ts'));

jiti(path.resolve(__dirname, 'drawing.test.ts'));
