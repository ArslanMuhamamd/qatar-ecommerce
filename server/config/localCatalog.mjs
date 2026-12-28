// Windows-only local catalog. The original PowerShell export is never overwritten.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { sampleOccasions } from "../utils/occasions.js";
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const backup = join(homedir(), 'marsa-products-backup.json');
const folder = join(homedir(), '.marsa-select');
const catalog = join(folder, 'products.json');

async function readProducts(file, initial) {
  const rows = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  if (!Array.isArray(rows) || (initial && rows.length !== 4))
    throw Error('Expected a backup of four products. Keep your current backend running.');
  for (const p of rows) {
    if (!p?.name || !p.slug || !p.description || !p.category ||
        !Number.isFinite(p.price) || !Number.isFinite(p.stock) ||
        !/^[a-f\d]{24}$/i.test(p._id) || !Array.isArray(p.images))
      throw Error('Invalid local product: ' + (p?.name || 'unknown'));
  }
  for (const key of ['slug','_id']) {
    if (new Set(rows.map(p=>p[key])).size !== rows.length) throw Error('Duplicate ' + key);
  }
  return rows;
}

export async function loadCatalog() {
  try { return await readProducts(catalog, false); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return readProducts(backup, true);
  }
}

export async function restoreLocal(Product, connection) {
  if (process.platform !== 'win32' || process.env.NODE_ENV === 'production' ||
      process.env.RENDER === 'true' || Product.db !== connection || connection.host !== '127.0.0.1')
    throw Error('Local catalog requires the Windows test database.');
  if (await Product.countDocuments()) throw Error('Local database must be empty before restore.');
  const rows = await loadCatalog();
  await mkdir(folder, {recursive:true});
  const preview = process.env.MARSA_OCCASIONS === "1" && process.env.MARSA_ORDER_TEST === "1";
  if (rows.length) await Product.insertMany(preview ? rows.map(sampleOccasions) : rows);
  if (process.env.MARSA_ORDER_TEST === '1') {
    // Both Resend paths read the key at send time, after dotenv has loaded.
    process.env.RESEND_API_KEY = '';
    console.log('MARSA ORDER TEST ACTIVE - Resend off, catalog writes off');
    return;
  }
  let previous;
  let busy = false;
  async function save() {
    if (busy || connection.readyState !== 1) return;
    busy = true;
    try {
      const data = await Product.find({}).sort({_id:1}).lean();
      const serialized = JSON.stringify(data, null, 2);
      if (serialized === previous) return;
      const temp = catalog + '.' + randomUUID() + '.tmp';
      await writeFile(temp, serialized, {flag:'wx'});
      await rename(temp, catalog);
      previous = serialized;
      console.log('MARSA CATALOG saved: ' + data.length + ' products');
    } finally { busy = false; }
  }
  await save();
  // Poll committed product state only, including inactive products and variant stock.
  setInterval(()=>save().catch(e=>console.error('MARSA CATALOG save failed:',e.message)),1500).unref();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = await readProducts(backup, true);
  const response = await fetch('http://127.0.0.1:5000/api/products', {
    redirect:'error',signal:AbortSignal.timeout(5000)
  });
  if (!response.ok) throw Error('Local API returned ' + response.status);
  const live = await response.json();
  const {isDeepStrictEqual} = await import('node:util');
  const sorted = list => [...list].sort((a,b)=>a._id.localeCompare(b._id));
  if (!Array.isArray(live) || !isDeepStrictEqual(sorted(rows), sorted(live)))
    throw Error('Live products differ from backup. Keep the backend running and update the backup.');
  console.table(rows.map(p=>({name:p.name,price:p.price,stock:p.stock,image:p.images[0]})));
  console.log('VERIFIED: 4 products match the local API');
}
