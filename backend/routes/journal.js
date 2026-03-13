const express = require('express');
const router = express.Router();
const db = require('../database');
const { analyzeJournalText } = require('../llm');

// POST /api/journal - Save a journal entry
router.post('/', (req, res) => {
    const { userId, ambience, text, emotion, summary, keywords } = req.body;

    if (!userId || !ambience || !text) {
        return res.status(400).json({ error: 'userId, ambience, and text are required.' });
    }

    const query = `
    INSERT INTO entries (userId, ambience, text, emotion, summary, keywords) 
    VALUES (?, ?, ?, ?, ?, ?)
  `;

    const keywordsStr = keywords ? JSON.stringify(keywords) : null;

    db.run(query, [userId, ambience, text, emotion, summary, keywordsStr], function (err) {
        if (err) {
            return res.status(500).json({ error: 'Failed to create entry', details: err.message });
        }
        res.status(201).json({ id: this.lastID, message: 'Entry created successfully' });
    });
});

// GET /api/journal/:userId - Return all entries
router.get('/:userId', (req, res) => {
    const { userId } = req.params;

    db.all('SELECT * FROM entries WHERE userId = ? ORDER BY createdAt DESC', [userId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to fetch entries', details: err.message });
        }

        // Parse keywords back to array
        const entries = rows.map(row => ({
            ...row,
            keywords: row.keywords ? JSON.parse(row.keywords) : []
        }));

        res.json(entries);
    });
});

// POST /api/journal/analyze - Analyze text using LLM
router.post('/analyze', async (req, res) => {
    const { text } = req.body;
    if (!text) {
        return res.status(400).json({ error: 'text is required.' });
    }

    try {
        const analysis = await analyzeJournalText(text);
        res.json(analysis);
    } catch (err) {
        res.status(500).json({ error: 'Failed to analyze text', details: err.message });
    }
});

// GET /api/journal/insights/:userId - Get aggregated insights
router.get('/insights/:userId', (req, res) => {
    const { userId } = req.params;

    db.all('SELECT ambience, emotion, keywords FROM entries WHERE userId = ?', [userId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to fetch insights', details: err.message });
        }

        if (rows.length === 0) {
            return res.json({
                totalEntries: 0,
                topEmotion: null,
                mostUsedAmbience: null,
                recentKeywords: []
            });
        }

        const totalEntries = rows.length;

        // Calculate most used ambience and top emotion
        const ambienceCounts = {};
        const emotionCounts = {};
        let allKeywords = [];

        rows.forEach(row => {
            if (row.ambience) {
                ambienceCounts[row.ambience] = (ambienceCounts[row.ambience] || 0) + 1;
            }
            if (row.emotion) {
                emotionCounts[row.emotion] = (emotionCounts[row.emotion] || 0) + 1;
            }
            if (row.keywords) {
                try {
                    allKeywords = allKeywords.concat(JSON.parse(row.keywords));
                } catch (e) { }
            }
        });

        // Find top emotion
        const topEmotion = Object.keys(emotionCounts).length > 0
            ? Object.keys(emotionCounts).reduce((a, b) => emotionCounts[a] > emotionCounts[b] ? a : b)
            : null;

        // Find most used ambience
        const mostUsedAmbience = Object.keys(ambienceCounts).length > 0
            ? Object.keys(ambienceCounts).reduce((a, b) => ambienceCounts[a] > ambienceCounts[b] ? a : b)
            : null;

        // Get 5 most frequent keywords
        const keywordCounts = {};
        allKeywords.forEach(k => {
            keywordCounts[k] = (keywordCounts[k] || 0) + 1;
        });

        const recentKeywords = Object.entries(keywordCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(entry => entry[0]);

        res.json({
            totalEntries,
            topEmotion,
            mostUsedAmbience,
            recentKeywords
        });
    });
});

module.exports = router;
