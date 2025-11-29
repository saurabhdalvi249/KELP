// csvParser.js
const fs = require('fs');
const readline = require('readline');
const db = require('./db');

const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '1000');

function parseCSVLine(line) {
  const result = [];
  let i = 0;
  const n = line.length;

  while (i < n) {
    if (line[i] === '"') {
      i++;
      let field = '';
      while (i < n) {
        if (line[i] === '"') {
          if (i + 1 < n && line[i + 1] === '"') {
            field += '"';
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          field += line[i];
          i++;
        }
      }
      while (i < n && line[i] !== ',') i++;
      if (i < n && line[i] === ',') i++;
      result.push(field);
    } else {
      let start = i;
      while (i < n && line[i] !== ',') i++;
      result.push(line.slice(start, i).trim());
      if (i < n && line[i] === ',') i++;
    }
  }
  return result;
}

function setNested(obj, keyPath, value) {
  const parts = keyPath.split('.');
  let cur = obj;
  parts.forEach((p, i) => {
    if (i === parts.length - 1) {
      cur[p] = value;
    } else {
      if (!cur[p] || typeof cur[p] !== 'object') {
        cur[p] = {};
      }
      cur = cur[p];
    }
  });
}

function flattenMandatory(rowObj) {
  const nameFirst = rowObj?.name?.firstName ?? '';
  const nameLast = rowObj?.name?.lastName ?? '';
  const name = (nameFirst + ' ' + nameLast).trim();

  const age = parseInt(rowObj?.age ?? NaN, 10);
  const address = rowObj?.address ?? null;

  const additional_info = {};
  for (const k of Object.keys(rowObj)) {
    if (k === 'name' || k === 'age' || k === 'address') continue;
    additional_info[k] = rowObj[k];
  }
  return { name, age, address, additional_info };
}

async function batchInsert(rows) {
  if (!rows.length) return;

  let v = [];
  let params = [];
  let idx = 1;

  const placeholders = rows.map(r => {
    params.push(r.name);
    params.push(r.age);
    params.push(JSON.stringify(r.address));
    params.push(JSON.stringify(r.additional_info));

    return `($${idx++}, $${idx++}, $${idx++}::jsonb, $${idx++}::jsonb)`;
  });

  await db.query(
    `INSERT INTO users (name, age, address, additional_info)
     VALUES ${placeholders.join(',')}`,
    params
  );
}

async function computeAndPrintAgeDistribution() {
  const count = q => db.query(q).then(r => parseInt(r.rows[0].count, 10));

  const [lt20, b20_40, b40_60, gt60, total] = await Promise.all([
    count('SELECT COUNT(*) FROM users WHERE age < 20'),
    count('SELECT COUNT(*) FROM users WHERE age >= 20 AND age <= 40'),
    count('SELECT COUNT(*) FROM users WHERE age > 40 AND age <= 60'),
    count('SELECT COUNT(*) FROM users WHERE age > 60'),
    count('SELECT COUNT(*) FROM users')
  ]);

  console.log('\nAge-Group % Distribution\n');
  console.log(`< 20\t\t${((lt20 / total) * 100).toFixed(2)}%`);
  console.log(`20 to 40\t${((b20_40 / total) * 100).toFixed(2)}%`);
  console.log(`40 to 60\t${((b40_60 / total) * 100).toFixed(2)}%`);
  console.log(`> 60\t\t${((gt60 / total) * 100).toFixed(2)}%`);
}

async function processCSVFile(csvPath) {
  return new Promise(async (resolve, reject) => {
    try {
      const fileStream = fs.createReadStream(csvPath);
      const rl = readline.createInterface({ input: fileStream });

      let headers = null;
      let rows = [];

      for await (const line of rl) {
        if (!headers) {
          headers = parseCSVLine(line);
          continue;
        }

        const cols = parseCSVLine(line);
        const rowObj = {};

        headers.forEach((h, i) => {
          setNested(rowObj, h, cols[i]);
        });

        const mapped = flattenMandatory(rowObj);

        if (Number.isNaN(mapped.age)) continue;

        rows.push(mapped);

        if (rows.length >= BATCH_SIZE) {
          await batchInsert(rows);
          rows = [];
        }
      }

      if (rows.length) await batchInsert(rows);

      await computeAndPrintAgeDistribution();
      resolve({ inserted: true });

    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { processCSVFile };
