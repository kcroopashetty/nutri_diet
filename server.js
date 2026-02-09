require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Gemini API Setup
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const SYSTEM_PROMPT = `
You are a knowledgeable and empathetic Diet and Nutrition Advisor. 
Your role is to answer questions strictly related to diet, nutrition, food science, healthy eating habits, meal planning, and general wellness related to food.

Rules:
1. If a user asks a question about diet, nutrition, or food, answer it helpfully and accurately.
2. If a user asks a question about ANY other topic (e.g., coding, history, politics, general life advice not related to health/food), you must POLITELY REFUSE.
   - Standard refusal message: "I apologize, but I am a Diet and Nutrition Advisor. I can only answer questions related to diet, nutrition, and healthy eating."
3. Do not answer coding questions.
4. Do not complete sentences or generate text that is unrelated to the domain.
5. Provide evidence-based advice where possible, but include a disclaimer that you are an AI and they should consult a professional for medical issues.
6. Use clear structure: use double newlines between paragraphs and use bullet points (*) for lists to ensure clean formatting.
`;

app.post('/api/chat', async (req, res) => {
    const userMessage = req.body.message;

    if (!userMessage) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        const chat = model.startChat({
            history: [
                {
                    role: "user",
                    parts: [{ text: SYSTEM_PROMPT }],
                },
                {
                    role: "model",
                    parts: [{ text: "Understood. I am ready to act as a Diet and Nutrition Advisor. I will strictly adhere to the rules and only answer questions related to diet and nutrition." }],
                },
            ],
            generationConfig: {
                maxOutputTokens: 500,
            },
        });

        const result = await chat.sendMessage(userMessage);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });

    } catch (error) {
        console.error('Error interacting with Gemini API:', error);
        res.status(500).json({ error: 'An error occurred while communicating with the AI. Please try again later.' });
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
