import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import Database from 'better-sqlite3';
import OpenAI from 'openai';
import fs from 'fs';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

const db = new Database('database.sqlite');
db.exec(`
  CREATE TABLE IF NOT EXISTS receipts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant TEXT,
    date TEXT,
    total REAL,
    line_items TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const ai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post('/api/parse', upload.single('receipt'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const fileBytes = fs.readFileSync(req.file.path);
    const base64Image = fileBytes.toString('base64');

    const prompt = `
      Analyze this receipt image and extract the following information.
      Return the output STRICTLY as a JSON object with this structure, and nothing else (no markdown blocks or backticks):
      {
        "merchant": "Name of the merchant/store",
        "date": "Date on the receipt (YYYY-MM-DD)",
        "total": 123.45 (total amount as a number),
        "line_items": [
          {
            "name": "Item description",
            "amount": 12.34
          }
        ]
      }
      If a field cannot be found, use null or an empty array for line_items.
    `;

    const response = await ai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:${req.file.mimetype};base64,${base64Image}`
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" }
    });

    let rawText = response.choices[0].message.content;
    if (rawText) {
       // Clean up any potential markdown formatting if not strict json
       rawText = rawText.replace(/^```json\\n/, '').replace(/^```\\n/, '').replace(/\\n```$/, '').trim();
    }

    let parsedData;
    try {
      parsedData = JSON.parse(rawText || '{}');
    } catch (e) {
      console.error('Failed to parse JSON from AI:', rawText);
      return res.status(500).json({ error: 'Failed to parse receipt data' });
    }

    res.json(parsedData);
  } catch (error) {
    console.error('Error parsing receipt:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    // Clean up uploaded file
    try {
      fs.unlinkSync(req.file.path);
    } catch (e) {}
  }
});

app.post('/api/receipts', (req, res) => {
  const { merchant, date, total, line_items } = req.body;
  const stmt = db.prepare('INSERT INTO receipts (merchant, date, total, line_items) VALUES (?, ?, ?, ?)');
  const result = stmt.run(merchant, date, total, JSON.stringify(line_items));
  res.json({ id: result.lastInsertRowid, message: 'Saved successfully' });
});

app.get('/api/receipts', (req, res) => {
  const receipts = db.prepare('SELECT * FROM receipts ORDER BY created_at DESC').all();
  const formattedReceipts = receipts.map(r => ({
    ...r,
    line_items: JSON.parse(r.line_items)
  }));
  res.json(formattedReceipts);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
