const { GoogleGenAI, Type, Schema } = require('@google/genai');
const crypto = require('crypto');
const db = require('./database');

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Analyzes journal text to extract emotion, summary, and keywords.
 * Checks the local cache first to save LLM cost and reduce response time.
 */
async function analyzeJournalText(text) {
    // 1. Hash the text using SHA-256 for caching (Cost reduction architecture point)
    const textHash = crypto.createHash('sha256').update(text).digest('hex');

    // 2. Check cache first
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM analysis_cache WHERE textHash = ?', [textHash], async (err, row) => {
            if (err) {
                console.error("Cache DB error:", err);
                // Continue to API call if cache fails instead of total failure
            }

            if (row) {
                console.log("CACHE HIT for analysis");
                // We parse keywords because they are stored as JSON string in DB
                return resolve({
                    emotion: row.emotion,
                    summary: row.summary,
                    keywords: JSON.parse(row.keywords)
                });
            }

            console.log("CACHE MISS for analysis, calling Gemini API...");

            // 3. Fallback to LLM if not in cache
            try {
                if (!process.env.GEMINI_API_KEY) {
                    throw new Error("Missing GEMINI_API_KEY in backend environment");
                }

                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: `Analyze the following journal entry and extract the primary emotion, a short summary (1 sentence), and up to 5 key themes/keywords.\n\nJournal Entry:\n"${text}"`,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                emotion: {
                                    type: Type.STRING,
                                    description: "The primary emotion felt by the user."
                                },
                                summary: {
                                    type: Type.STRING,
                                    description: "A single sentence summary of the journal entry."
                                },
                                keywords: {
                                    type: Type.ARRAY,
                                    items: { type: Type.STRING },
                                    description: "Up to 5 key themes or keywords."
                                }
                            },
                            required: ["emotion", "summary", "keywords"]
                        }
                    }
                });

                const resultJsonStr = response.text;
                const result = JSON.parse(resultJsonStr);

                // 4. Save to cache asynchronously (don't block the return)
                db.run(
                    'INSERT OR IGNORE INTO analysis_cache (textHash, emotion, summary, keywords) VALUES (?, ?, ?, ?)',
                    [textHash, result.emotion, result.summary, JSON.stringify(result.keywords)],
                    (insertErr) => {
                        if (insertErr) {
                            console.error("Failed to insert into analysis cache:", insertErr.message);
                        }
                    }
                );

                resolve(result);

            } catch (error) {
                console.error("LLM Error:", error);
                reject(error);
            }
        });
    });
}

module.exports = { analyzeJournalText };
