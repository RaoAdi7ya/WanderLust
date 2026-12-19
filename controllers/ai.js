const Groq = require("groq-sdk");
const Listing = require("../models/listing");

const apiKey = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY;
let groq;
if (apiKey) {
  groq = new Groq({ apiKey });
}

module.exports.chat = async (req, res) => {
  try {
    const { message, chatHistory } = req.body || {};

    if (!apiKey || !groq) {
      return res.status(500).json({
        error: "Groq API key is missing. Please add GROQ_API_KEY to your .env file.",
      });
    }

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Fetch all listings to supply context to the AI model
    const listings = await Listing.find({}, "title description price location country category");

    // Format the listings details into a compact text block for the system instructions
    const listingsContext = listings
      .map((l, index) => {
        return `${index + 1}. [${l.title}] located in ${l.location}, ${l.country} (${l.category}). Price: ₹${l.price.toLocaleString("en-IN")}/night. Description: ${l.description}`;
      })
      .join("\n\n");

    const systemInstruction = `You are "Wandy", the friendly AI Travel Planner and assistant for WanderLust (a rental platform like Airbnb).
Your goal is to help users find properties and plan their trips.
You MUST suggest properties exclusively or primarily from the following list of active listings on our platform:
${listingsContext}

Always respond in a helpful, conversational manner. If a user asks for recommendations, match their request to the listings above.
When recommending a listing, mention its title, location, country, price per night, and why it fits their search.
If no listing matches their query perfectly, recommend the closest one and politely mention it's the best option available.
Use clear, easy-to-read markdown styling. Keep your answers concise but warm.`;

    // Map chatHistory to OpenAI/Groq chat completions format
    const messages = [{ role: "system", content: systemInstruction }];

    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((msg) => {
        if (msg && msg.text) {
          messages.push({
            role: msg.role === "user" ? "user" : "assistant",
            content: msg.text,
          });
        }
      });
    }

    messages.push({
      role: "user",
      content: message,
    });

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content || "Sorry, I couldn't generate a response.";
    res.json({ reply });
  } catch (err) {
    console.error("AI chat unavailable");
    res.status(500).json({
      error: "Failed to generate AI response. Make sure your GROQ_API_KEY is valid.",
    });
  }
};
