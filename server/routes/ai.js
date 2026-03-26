import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Ensure only authenticated users can use the AI generation
router.use(verifyToken);

router.post('/generate', async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ message: 'Prompt is required' });
  }

  try {
    // Send API request to local Ollama instance (default port 11434)
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'mistral',
        prompt: prompt,
        stream: false  // We want the entire response at once instead of a stream
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API returned status ${response.status}`);
    }

    const data = await response.json();
    
    // Return the generated text string
    res.json({ response: data.response });

  } catch (error) {
    console.error('Ollama Generation Error:', error.message || error);
    
    // Provide a helpful error message to handle cases where Ollama is closed or uninstalled
    res.status(500).json({ 
      message: 'Failed to generate AI response. Please ensure Ollama is running locally and the "mistral" model is installed (run `ollama run mistral` in terminal).',
      error: error.message
    });
  }
});

router.post('/business-insights', async (req, res) => {
  try {
    const { data, problems } = req.body;
    
    const prompt = `
You are an elite enterprise business consultant.

Company Data:
${JSON.stringify(data, null, 2)}

Mathematically Detected Problems:
${JSON.stringify(problems, null, 2)}

Tasks:
1. Explain each problem strictly and clearly.
2. Suggest practical, actionable solutions for the SDR team.
3. Predict algorithmic future risks if mathematical trends are not reversed.
4. Suggest overarching improvements for the funnel ecosystem.

Keep the response cleanly structured in Markdown format. Do not write filler code, only the structured business strategy.
`;

    const ollamaResponse = await fetch(process.env.OLLAMA_API || 'http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'mistral',
        prompt,
        stream: false
      })
    });

    if (!ollamaResponse.ok) {
      throw new Error(`Ollama local engine failed: ${ollamaResponse.statusText}`);
    }

    const aiData = await ollamaResponse.json();
    res.json({ response: aiData.response });
  } catch (error) {
    console.error('AI Consultant Pipeline Error:', error);
    res.status(500).json({ message: 'AI Consultant engine computationally failed or is unreachable.' });
  }
});

router.post('/outreach-from-insights', async (req, res) => {
  try {
    const { insights } = req.body;
    
    if (!insights) return res.status(400).json({ message: 'No mathematical insights bound.' });

    const prompt = `
You are an elite Sales Development Representative (SDR) director. Based strictly on the following AI Business Consultant strategy, write a single Outreach Email Template that our SDRs can send to potential leads to directly address these systemic issues or utilize these operational pivots securely.

The message MUST inherently be:
- Extremely Professional in tone
- Short and concise (strictly under 100 words)
- Highly actionable for the lead

AI Business Consultant Strategy:
${insights}

Output exclusively the email template structure without filler wrappers.
`;

    const ollamaResponse = await fetch(process.env.OLLAMA_API || 'http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'mistral',
        prompt,
        stream: false
      })
    });

    if (!ollamaResponse.ok) {
      throw new Error(`Ollama local engine failed: ${ollamaResponse.statusText}`);
    }

    const aiData = await ollamaResponse.json();
    res.json({ message: aiData.response });
  } catch (error) {
    console.error('AI Outreach Pipeline Error:', error);
    res.status(500).json({ message: 'Mistral SDR generator natively failed.' });
  }
});

export default router;
