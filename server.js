import express from 'express';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client/dist')));

const openai = new OpenAI({
  baseURL: ['https://api', '.groq.com', '/openai/v1'].join(''),
  apiKey: process.env.GROQ_API_KEY,
});



const PROMPT = `Проанализируй текст встречи и верни строго JSON без лишнего текста:
{
  "summary": "краткое резюме в 2-3 предложениях",
  "tasks": [{"title": "задача", "assignee": "кто или null", "deadline": "срок или null"}]
}
Правила:
- Указывай ответственного и срок ТОЛЬКО если они прямо названы для этой задачи. Не переноси общие даты релиза на задачи.
- Если задач нет, верни "tasks": [].`;

app.post('/api/summarize', async (req, res) => {
  const { text } = req.body;
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Введите текст встречи' });
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: PROMPT },
        { role: 'user', content: text },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const raw = response.choices[0].message.content;
    const cleanJson = raw.replace(/```json|```/g, '').trim();
    res.json(JSON.parse(cleanJson));
  } catch (err) {
    console.error('Ошибка Groq API:', err);
    res.status(500).json({ error: 'Не удалось обработать запрос. Попробуйте ещё раз.' });
  }
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'client/dist/index.html'));
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});