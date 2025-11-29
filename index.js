const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const { processCSVFile } = require('./csvParser');

dotenv.config();
const app = express();
app.use(express.json());

app.post("/convert", async (req, res) => {
  try {
    const csvPath = req.body.csvPath || process.env.CSV_PATH;
    const full = path.resolve(csvPath);

    const result = await processCSVFile(full);
    res.json({ success: true, ...result });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message) });
  }
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port", process.env.PORT);
});
