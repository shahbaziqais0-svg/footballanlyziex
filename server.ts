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

// Initialize Google GenAI SDK using GEMINI_API_KEY from environment
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// API Endpoint to analyze match sheets or text with Gemini (Text & Vision)
app.post('/api/analyze-match-sheet', async (req, res) => {
  try {
    const { imageBase64, mimeType, matchInfo } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in environment secrets.' });
    }

    const prompt = `شما یک دستیار تحلیل آماری فوتبال حرفه‌ای هستید. بر اساس تصویر اسکرین‌شات یا گزارش بازی ارسال شده (و اطلاعات بازی: ${matchInfo || 'نامشخص'})، اطلاعات آماری را استخراج کنید و یک تحلیل کیفی، ساختاریافته و تخصصی ارائه دهید. 
توجه مهم: شما به هیچ وجه حق ندارید عدد احتمال (Probability) یا ضریب (Odds) تولید کنید. اعداد احتمال باید صرفاً از موتور آماری پایتون (Negative Binomial, Poisson) استخراج شوند. وظیفه شما فقط تفسیر کیفی روند بازی، فشار تیمی، وضعیت کارت‌ها و نکات تاکتیکی است.

لطفاً خروجی را با فرمت JSON یا ساختاریافته زیر شامل بخش‌های زیر بدهید:
1. خلاصه وضعیت بازی (Match State Summary)
2. تحلیل فشار و روند تاکتیکی (Tactical & Pressure Analysis)
3. بررسی غیبت‌ها یا کارت‌ها (Cards & Disciplinary Impact)
4. نکات کلیدی برای مدل آماری (Key Notes for Statistical Engine)`.trim();

    const parts: any[] = [prompt];

    if (imageBase64) {
      parts.push({
        inlineData: {
          data: imageBase64,
          mimeType: mimeType || 'image/png'
        }
      });
    }

    // Using gemini-2.5-flash as default model alias for text/vision analysis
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
  console.log(`Server running on port ${PORT}`);
});
