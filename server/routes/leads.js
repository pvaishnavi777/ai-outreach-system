import express from 'express';
import multer from 'multer';
import csvParser from 'csv-parser';
import stream from 'stream';
import db from '../../database/db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(verifyToken);

// GET ALL LEADS
router.get('/', async (req, res) => {
  try {
    const [leads] = await db.query('SELECT * FROM leads WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(leads);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error loading leads' });
  }
});

// ADD SINGLE LEAD
router.post('/', async (req, res) => {
  const { name, email, company } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO leads (user_id, name, email, company) VALUES (?, ?, ?, ?)',
      [req.user.id, name, email, company]
    );
    res.status(201).json({ id: result.insertId, user_id: req.user.id, name, email, company });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error saving lead' });
  }
});

// EDIT LEAD
router.put('/:id', async (req, res) => {
  const { name, email, company } = req.body;
  const leadId = req.params.id;
  try {
    await db.query(
      'UPDATE leads SET name = ?, email = ?, company = ? WHERE id = ? AND user_id = ?',
      [name, email, company, leadId, req.user.id]
    );
    res.json({ message: 'Lead updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error updating lead' });
  }
});

// DELETE LEAD
router.delete('/:id', async (req, res) => {
  const leadId = req.params.id;
  try {
    await db.query('DELETE FROM leads WHERE id = ? AND user_id = ?', [leadId, req.user.id]);
    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error deleting lead' });
  }
});

// UPLOAD CSV BULK IMPORT
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  const results = [];
  const bufferStream = new stream.PassThrough();
  bufferStream.end(req.file.buffer);

  bufferStream
    .pipe(csvParser())
    .on('data', (data) => results.push(data))
    .on('end', async () => {
      try {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        let count = 0;
        for (const row of results) {
          const name = row.name || row.Name || row.NAME || '';
          const email = row.email || row.Email || row.EMAIL || row['e-mail'] || '';
          const company = row.company || row.Company || row.COMPANY || '';

          if (email) {
            await connection.query(
              'INSERT INTO leads (user_id, name, email, company) VALUES (?, ?, ?, ?)',
              [req.user.id, name, email, company]
            );
            count++;
          }
        }

        await connection.commit();
        connection.release();
        
        res.json({ message: `Successfully imported ${count} leads` });
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Bulk CSV import failed' });
      }
    })
    .on('error', (err) => {
      console.error(err);
      res.status(500).json({ message: 'Failed to parse the CSV file' });
    });
});

export default router;
