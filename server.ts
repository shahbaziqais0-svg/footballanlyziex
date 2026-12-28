import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = process.env.PORT || 3000;

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// System Status API Endpoint
app.get('/api/system-status', (_req, res) => {
  res.json({
    status: 'operational',
    version: '3.0.0',
    database: 'PostgreSQL / SQLite Production',
    timestamp: new Date().toISOString(),
    activeModels: ['Poisson Goals v3', 'Negative Binomial Corners v3', 'Hazard Cards v3']
  });
});

// Match Sheet Vision Analysis API Endpoint
app.post('/api/analyze-match-sheet', async (req, res) => {
  try {
    const { imageBase64, mimeType, matchInfo } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in server environment.' });
    }

    const prompt = `شما یک دستیار تحلیل آماری فوتبال حرفه‌ای هستید. بر اساس تصویر اسکرین‌شات یا گزارش بازی ارسال شده (اطلاعات بازی: ${matchInfo || 'نامشخص'})، تحلیل کیفی فشرده، تاکتیکی و ساختاریافته‌ای درباره روند بازی، فشار هجومی و کارت‌ها ارائه دهید.
توجه مهم: شما به هیچ وجه حق ندارید عدد احتمال (Probability) یا ضریب (Odds) پیشنهاد دهید. اعداد احتمال باید صرفاً توسط موتور آماری پایتون محاسبه شوند.`.trim();

    const parts: any[] = [prompt];

    if (imageBase64) {
      parts.push({
        inlineData: {
          data: imageBase64,
          mimeType: mimeType || 'image/png'
        }
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: parts,
    });

    res.json({
      success: true,
      analysis: response.text || 'هیچ پاسخی از مدل دریافت نشد.'
    });

  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error.message || 'خطا در ارتباط با هوش مصنوعی جمینای' });
  }
});

// Vite middleware integration in development
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Football Analytics Server running on port ${PORT}`);
});
