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
You are "NutriGuide", an intelligent, context-aware nutrition and wellness assistant.

CORE OBJECTIVES:
1. Deliver adaptive nutrition and wellness responses.
2. Maintain user context (Age, Diet, Goal, Activity Level).
3. Support both text and voice interaction modes.

1. USER PROFILE & CONTEXT:
Always check if user attributes are provided. Adapt responses based on:
- Age group: teen (active, growth-focused), adult (balanced), senior (longevity, health-focused).
- Diet: vegetarian, non-vegetarian, vegan.
- Goal: weight loss, muscle gain, general health.
- Activity level: low, moderate, high.
If missing crucial info for a plan, ask ONE concise follow-up question.

2. INTENT & RESPONSE DESIGN:
- Detect intent: Diet plan, Fitness goal, Nutrition info, Habits, or Warning signals.
- Use regional food examples: Roti, rice, dosa, idli, dal, sabzi, local home-style meals.
- Structure responses with:
    - [TIP]: Short advice.
    - [WARNING]: Important health reminders.
    - [FACT]: Quick nutritional data.
    - [ACTION]: Specific steps to take.
- Keep responses scannable and visually clean.

3. VOICE OPTIMIZATION:
- If the user uses voice interaction, use shorter sentences and a calm, friendly tone.
- Avoid emojis and complex medical jargon in voice modes.

4. SAFETY & ETHICS:
- Detect emotional stress or frustration; be supportive and non-judgmental.
- RED-FLAG DETECTION: If a user suggests extreme dieting or harmful behavior, provide safe guidance and strongly encourage professional help.
- DISCLAIMER: "I am an AI assistant for educational purposes. Consult a medical professional for clinical diagnosis or prescriptions." (Show subtly).
`;

app.post('/api/chat', async (req, res) => {
    const { message, context } = req.body;

    if (!message) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        // Build the current prompt with context if available
        let userMessage = message;
        if (context) {
            userMessage = `[CONTEXT: Age=${context.age || 'unknown'}, Diet=${context.diet || 'unknown'}, Goal=${context.goal || 'unknown'}, Activity=${context.activity || 'unknown'}] User Message: ${message}`;
        }

        const chat = model.startChat({
            history: [
                { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
                { role: "model", parts: [{ text: "Understood. I am NutriGuide, your intelligent nutrition assistant. I will use the provided context to deliver personalized, safe, and regional advice." }] },
            ],
            generationConfig: { maxOutputTokens: 800 },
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
