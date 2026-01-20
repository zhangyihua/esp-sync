import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.test first, then fall back to .env
config({ path: resolve(process.cwd(), '.env.test') });
config({ path: resolve(process.cwd(), '.env') });
