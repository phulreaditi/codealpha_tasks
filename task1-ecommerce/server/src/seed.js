import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from './models/Product.js';

const img = (seed) => `https://picsum.photos/seed/${seed}/600/450`;
const products = [
  ['Enamel Camp Mug', 'Speckled steel mug that survives drops and campfires.', 14, 'Kitchen', 'mug', 40],
  ['Linen Tea Towel Set', 'Set of three washed linen towels.', 22, 'Kitchen', 'towel', 30],
  ['Brass Pour-over Kettle', 'Gooseneck kettle for precise pouring.', 58, 'Kitchen', 'kettle', 12],
  ['Waxed Canvas Tote', 'Roomy tote with a water-resistant finish.', 46, 'Bags', 'tote', 25],
  ['Leather Card Wallet', 'Slim vegetable-tanned leather wallet.', 32, 'Bags', 'wallet', 35],
  ['Field Notebook (3-pack)', 'Pocket notebooks with dotted pages.', 12, 'Stationery', 'notebook', 80],
  ['Brass Pen', 'Refillable pen that ages beautifully.', 28, 'Stationery', 'pen', 50],
  ['Beeswax Candle', 'Hand-poured, 40-hour burn time.', 18, 'Home', 'candle', 60],
  ['Ceramic Plant Pot', 'Glazed pot with drainage tray.', 24, 'Home', 'pot', 20],
  ['Wool Throw Blanket', 'Heavy woven throw in charcoal.', 79, 'Home', 'blanket', 10],
].map(([name, description, price, category, seed, stock]) => ({ name, description, price, category, image: img(seed), stock }));

await mongoose.connect(process.env.MONGODB_URI);
await Product.deleteMany({});
await Product.insertMany(products);
console.log(`Seeded ${products.length} products`);
await mongoose.disconnect();
