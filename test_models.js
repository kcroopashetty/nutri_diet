require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.API_KEY);

async function listModels() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        // There isn't a direct list method on the instance easily accessible in all versions, 
        // but we can try a simple generation with a known stable model to check auth,
        // or use the model-listing if available.
        // Actually, the error message said "Call ListModels to see the list".
        // The SDK might not expose it directly in the main class in older versions, but let's try.
        // Inspecting the SDK or just trying 'gemini-pro' is faster.
        console.log("Trying gemini-pro...");
        const proModel = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await proModel.generateContent("Hello");
        console.log("gemini-pro works:", result.response.text());
    } catch (error) {
        console.error("Error:", error.message);
    }
}

listModels();
