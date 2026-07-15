import { initDatabase, seedDatabase } from '../db.js';

function main() {
  initDatabase();
  seedDatabase();
  console.log('Database setup complete.');
}

main();
