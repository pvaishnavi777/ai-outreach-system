import express from 'express';
import multer from 'multer';
import csvParser from 'csv-parser';
import fs from 'fs';
import db from '../../database/db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(verifyToken);
const upload = multer({ dest: 'uploads/' });

router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No CSV file uploaded' });

  const results = [];
  try {
    fs.createReadStream(req.file.path)
      .pipe(csvParser())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        try {
          const connection = await db.getConnection();
          await connection.beginTransaction();

          for (const row of results) {
            // Flexible Data Parsing accounting for upper and lowercase CSV schema imports
            const revenue = parseFloat(row.revenue || row.Revenue || 0);
            const expenses = parseFloat(row.expenses || row.Expenses || 0);
            const leads = parseInt(row.leads || row.Leads || 0, 10);
            const conversions = parseInt(row.conversions || row.Conversions || 0, 10);
            const marketing_spend = parseFloat(row.marketing_spend || row['Marketing Spend'] || row.marketingSpend || 0);
            
            // Assume recorded_date is explicitly supplied or use current standard formatting
            const date = row.date || row.Date || new Date().toISOString().split('T')[0];

            await connection.query(
              'INSERT INTO performance_data (user_id, revenue, expenses, leads, conversions, marketing_spend, recorded_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
              [req.user.id, revenue, expenses, leads, conversions, marketing_spend, date]
            );
          }
          await connection.commit();
          connection.release();
          
          fs.unlinkSync(req.file.path); // Flush temporary buffer
          res.json({ message: 'Performance CSV Ingested Successfully', totalRecords: results.length });
        } catch (err) {
          console.error(err);
          res.status(500).json({ message: 'Database transactional error importing performance numbers' });
        }
      });
  } catch (error) {
    res.status(500).json({ message: 'Failed to stream and parse CSV entirely' });
  }
});

// GET AUTOMATED AI PERFORMANCE ANALYSIS
router.get('/analysis', async (req, res) => {
  try {
    const [data] = await db.query('SELECT * FROM performance_data WHERE user_id = ? ORDER BY recorded_date DESC', [req.user.id]);
    
    if (data.length === 0) {
      return res.json({ 
        problems: [], 
        insights: ["Awaiting ingestion. Please upload performance CSV data to generate automated analytical insights."] 
      });
    }

    const latest = data[0];
    const totalRevenue = data.reduce((sum, row) => sum + Number(row.revenue), 0);
    const totalExpenses = data.reduce((sum, row) => sum + Number(row.expenses), 0);
    const totalLeads = data.reduce((sum, row) => sum + Number(row.leads), 0);
    const totalConversions = data.reduce((sum, row) => sum + Number(row.conversions), 0);
    const totalSpend = data.reduce((sum, row) => sum + Number(row.marketing_spend), 0);

    const problems = [];
    const insights = [];

    // Condition 1: Pure Profit Margins
    if (totalExpenses > totalRevenue) {
      problems.push(`Overall expenses ($${totalExpenses.toLocaleString()}) exceed cumulative revenue ($${totalRevenue.toLocaleString()}). The business is operating at a mathematical loss.`);
    } else if (totalRevenue > totalExpenses * 1.5) {
      insights.push(`Strong profit margins detected natively! Revenue is vastly outpacing raw calculated expenses.`);
    } else {
      insights.push(`Consistent margins mapped. Revenue securely covers expenses.`);
    }

    // Condition 2: Pipeline Conversion Stability
    const conversionRate = totalLeads > 0 ? (totalConversions / totalLeads) * 100 : 0;
    if (totalLeads > 0 && conversionRate < 5) {
      problems.push(`Conversion rate is alarmingly low at ${conversionRate.toFixed(2)}%. The sales funnel requires immediate SDR optimization.`);
    } else if (conversionRate >= 10) {
      insights.push(`Exceptional pipeline conversion rate (${conversionRate.toFixed(2)}%) logged! Sales pipeline flows are highly optimized.`);
    }

    // Condition 3: Customer Acquisition Costing (CAC Vectors)
    if (totalConversions > 0) {
      const cac = totalSpend / totalConversions;
      insights.push(`Global Average Customer Acquisition Cost (CAC) equates securely to $${cac.toFixed(2)} per user.`);
      if (cac > (totalRevenue / totalConversions) * 0.5) {
        problems.push(`Customer Acquisition Cost ($${cac.toFixed(2)}) is dangerously consuming over 50% of the average revenue generated per conversion. Extremely high-risk threshold flag!`);
      }
    } else if (totalSpend > 0 && totalConversions === 0) {
      problems.push(`Marketing spend vectors are entirely inefficient. $${totalSpend.toLocaleString()} algorithmically spent yielding 0 explicit conversions.`);
    }

    // Condition 4: Moment Tracking
    if (data.length > 1) {
      const prev = data[1];
      if (Number(latest.revenue) > Number(prev.revenue)) {
        insights.push("Recent chronological timeline distributions indicate a positive upward velocity in Period-over-Period revenue.");
      } else if (Number(latest.revenue) < Number(prev.revenue) * 0.8) {
        problems.push("Severe revenue dropout detected spanning the most recent reporting period compared directly to previous algorithmic timelines.");
      }
    }

    // Output mapped structures directly requested by constraints
    res.json({ problems, insights });
  } catch (error) {
    console.error('Automated Analysis routing error:', error);
    res.status(500).json({ message: 'Internal Server Error analyzing algorithmic metrics' });
  }
});

export default router;
