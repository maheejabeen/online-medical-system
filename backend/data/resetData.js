// npm run seed → write fresh demo data to the data file
import 'dotenv/config';
import { resetDb } from '../src/db.js';

await resetDb();
console.log('Demo data reset.');
