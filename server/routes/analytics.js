import express from 'express';
import db from '../../database/db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(verifyToken);

// High-level KPI Summary
router.get('/summary', async (req, res) => {
  try {
    const [[{ total_campaigns }]] = await db.query('SELECT COUNT(*) as total_campaigns FROM campaigns WHERE user_id = ?', [req.user.id]);
    const [[{ total_leads }]] = await db.query('SELECT COUNT(*) as total_leads FROM leads WHERE user_id = ?', [req.user.id]);
    
    // Aggregating global status mapping
    const [[stats]] = await db.query(`
      SELECT 
        SUM(CASE WHEN cl.status = 'sent' THEN 1 ELSE 0 END) AS emails_sent,
        SUM(CASE WHEN cl.status = 'failed' THEN 1 ELSE 0 END) AS emails_failed,
        SUM(CASE WHEN cl.status = 'pending' THEN 1 ELSE 0 END) AS emails_pending
      FROM campaign_leads cl
      JOIN campaigns c ON cl.campaign_id = c.id
      WHERE c.user_id = ?
    `, [req.user.id]);

    res.json({
      total_campaigns: total_campaigns || 0,
      total_leads: total_leads || 0,
      emails_sent: stats.emails_sent || 0,
      emails_failed: stats.emails_failed || 0,
      emails_pending: stats.emails_pending || 0
    });
  } catch (error) {
    console.error('Analytics Summary Error:', error);
    res.status(500).json({ message: 'Error loading analytics mapping' });
  }
});

// Chart Data mapping the last 7 days of campaign momentum
router.get('/chart', async (req, res) => {
  try {
    const [chartData] = await db.query(`
      SELECT DATE(c.created_at) as date, COUNT(DISTINCT c.id) as campaigns_launched, COUNT(cl.lead_id) as leads_reached
      FROM campaigns c
      LEFT JOIN campaign_leads cl ON c.id = cl.campaign_id
      WHERE c.user_id = ? AND c.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(c.created_at)
      ORDER BY date ASC
    `, [req.user.id]);

    // Format for Recharts easily by mapping Date string
    const formattedData = chartData.map(row => ({
      name: new Date(row.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      campaigns: row.campaigns_launched,
      outreach: row.leads_reached
    }));

    res.json(formattedData);
  } catch (error) {
    console.error('Analytics Chart Error:', error);
    res.status(500).json({ message: 'Error loading charting data' });
  }
});

export default router;
