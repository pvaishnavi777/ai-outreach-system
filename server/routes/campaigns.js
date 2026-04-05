import express from 'express';
import db from '../../database/db.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import sendEmail from '../utils/email.js';

const router = express.Router();
router.use(verifyToken);

// GET ALL CAMPAIGNS - FIXED
router.get('/', async (req, res) => {
  try {
    const [campaigns] = await db.query(`
      SELECT c.*, 
        COUNT(cl.lead_id) AS lead_count,
        SUM(CASE WHEN cl.status = 'sent' THEN 1 ELSE 0 END) AS sent_count,
        SUM(CASE WHEN cl.status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
        SUM(CASE WHEN cl.status = 'pending' THEN 1 ELSE 0 END) AS pending_count
      FROM campaigns c
      LEFT JOIN campaign_leads cl ON c.id = cl.campaign_id     -- FIXED: changed c.campaign_id → c.id
      WHERE c.user_id = ?
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `, [req.user.id]);   // Use actual user id from token, not hardcoded 999

    res.json(campaigns);
  } catch (error) {
    console.error("Campaigns GET Error:", error);
    res.status(500).json({ message: 'Server Error loading campaigns' });
  }
});
// GET SPECIFIC CAMPAIGN details
router.get('/:id', async (req, res) => {
  try {
    const [campaigns] = await db.query('SELECT * FROM campaigns WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (campaigns.length === 0) return res.status(404).json({ message: 'Campaign not found' });

    // Join responses into the leads extraction
    const [leads] = await db.query(`
      SELECT l.*, cl.status, r.message as response_message, r.created_at as response_date 
      FROM leads l
      JOIN campaign_leads cl ON l.id = cl.lead_id
      LEFT JOIN responses r ON l.id = r.lead_id AND cl.campaign_id = r.campaign_id
      WHERE cl.campaign_id = ?
    `, [req.params.id]);

    res.json({ ...campaigns[0], leads });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error loading campaign details' });
  }
});

// SIMULATE INBOUND REPLY WEBHOOK
router.post('/:id/reply', async (req, res) => {
  const { leadId, message } = req.body;
  const campaignId = req.params.id;

  try {
    const connection = await db.getConnection();
    await connection.beginTransaction();

    await connection.query(
      'INSERT INTO responses (campaign_id, lead_id, message) VALUES (?, ?, ?)',
      [campaignId, leadId, message]
    );

    // Update native link column
    await connection.query(
      'UPDATE campaign_leads SET status = ? WHERE campaign_id = ? AND lead_id = ?',
      ['responded', campaignId, leadId]
    );

    await connection.commit();
    connection.release();

    res.json({ success: true, message: 'Response recorded securely' });
  } catch (error) {
    console.error('Failed to log response mapping:', error);
    res.status(500).json({ message: 'Webhook failed to process' });
  }
});

// CREATE CAMPAIGN & START BACKGROUND OUTREACH TASK
router.post('/', async (req, res) => {
  const { name, template, tone, leadIds } = req.body;
  if (!name) return res.status(400).json({ message: 'Campaign name is required' });

  try {
    const connection = await db.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO campaigns (user_id, name, template, tone) VALUES (?, ?, ?, ?)',
      [req.user.id, name, template || '', tone || 'formal']   // Make sure it's using req.user.id
    );

    const campaignId = result.insertId;

    if (leadIds && Array.isArray(leadIds) && leadIds.length > 0) {
      const values = leadIds.map(leadId => [campaignId, leadId, 'pending']);
      await connection.query(
        'INSERT INTO campaign_leads (campaign_id, lead_id, status) VALUES ?',
        [values]
      );
    }

    await connection.commit();
    connection.release();

    // Fire off async background job (non-blocking!)
    if (leadIds && leadIds.length > 0) {
      processCampaignEmails(campaignId, req.user.id, template, tone || 'formal', leadIds).catch(console.error);
    }

    res.status(201).json({ id: campaignId, name, template, tone, leadCount: leadIds?.length || 0 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error creating campaign' });
  }
});

// BACKGROUND OUTREACH WORKER
async function processCampaignEmails(campaignId, userId, userTemplate, tone, leadIds) {
  console.log(`Campaign ${campaignId}: Starting Advanced AI background job for ${leadIds.length} leads. Tone: ${tone}`);

  for (const leadId of leadIds) {
    try {
      const [leads] = await db.query('SELECT * FROM leads WHERE id = ? AND user_id = ?', [leadId, userId]);
      if (leads.length === 0) continue;
      const lead = leads[0];

      const leadName = lead.name || 'there';
      const companyName = lead.company || 'your company';

      // Advanced Prompt Engineering
      const engineeredPrompt = `
You are an expert ${tone} Sales Development Representative. Your goal is to write a highly converting, personalized outreach email.
Use the following context provided by the user to base your pitch on: "${userTemplate}"

Lead Details:
- Name: ${leadName}
- Company: ${companyName}

Instructions: 
1. Personalize the email thoughtfully for ${leadName} prioritizing resolving pain points for someone working at ${companyName}.
2. Keep the length concise but impactful.
3. Ensure the tone is distinctly ${tone}. 
4. Do not include any conversational filler before or after the email (e.g. no "Here is your email:"). Output strictly the exact text of the email body so it can be sent instantly.
      `;

      // Query Local AI
      let aiOutput = '';
      try {
        const ollamaRes = await fetch('http://localhost:11434/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'mistral', prompt: engineeredPrompt, stream: false })
        });

        if (ollamaRes.ok) {
          const data = await ollamaRes.json();
          aiOutput = data.response;
        } else {
          throw new Error('Local AI refused request');
        }
      } catch (aiError) {
        console.error(`AI Generation Failed for lead ${leadId}:`, aiError.message);
        throw new Error('AI Engine Offline');
      }

      // Send Email via Nodemailer
      await sendEmail(lead.email, `Personalized Outreach from AI (${companyName})`, aiOutput);

      await db.query('UPDATE campaign_leads SET status = ? WHERE campaign_id = ? AND lead_id = ?', ['sent', campaignId, leadId]);

    } catch (err) {
      console.error(`Campaign ${campaignId}: Failed processing for lead ${leadId}`);
      await db.query('UPDATE campaign_leads SET status = ? WHERE campaign_id = ? AND lead_id = ?', ['failed', campaignId, leadId]);
    }
  }

  console.log(`Campaign ${campaignId}: AI Worker fully completed execution.`);
}

export default router;
