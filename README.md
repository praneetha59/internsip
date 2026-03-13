# AI-Assisted Journal System

A full-stack application for ArvyaX users to track their therapeutic nature sessions, record their journal entries, and interact with an LLM.

## Features
- **Modern UI**: Built with React, Vite, and Tailwind CSS v4.
- **Node.js Backend**: Express.js with a local SQLite database for easy setup.
- **LLM Integration**: Uses the official Google GenAI SDK (`@google/genai`) to extract structured insights (emotion, summary, keywords) from user text.
- **Insights & History**: View past journal entries and real-time statistics of your mental state based on AI analysis.
- **Containerized**: Fully deployable via Docker Compose.
- **LLM Caching**: Repeated analysis texts are cached in the SQLite database to reduce costs and latency.
- **Rate Limiting**: API routes are protected by `express-rate-limit`.

## Prerequisites
- Node.js (v18+)
- (OR) Docker and Docker Compose
- A Google Gemini API Key

## Getting Started (Local Development)

1. **Clone and Install Backend**
   ```bash
   cd backend
   npm install
   ```

2. **Configure Backend Environment**
   Open `backend/.env` and insert your Gemini AI key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3001
   ```

3. **Start Backend**
   ```bash
   npm start
   # The backend will start on http://localhost:3001
   ```

4. **Install and Start Frontend**
   Open a new terminal.
   ```bash
   cd frontend
   npm install
   npm run dev
   # The frontend will start on http://localhost:5173
   ```

## Getting Started (Docker Compose)

The easiest way to run the application is via Docker Compose.

1. Create a `backend/.env` and insert your Gemini API key as above.
2. In the root directory, run:
   ```bash
   docker-compose up --build
   ```
3. Visit `http://localhost:5173` to see the application.

## API Documentation

### `POST /api/journal`
Create a new journal entry.
- **Payload**: `{ "userId": "user_123", "ambience": "forest", "text": "...", "emotion": "calm", "summary": "...", "keywords": ["..."] }`
- **Returns**: `{ "id": 1, "message": "..." }`

### `GET /api/journal/:userId`
Fetch all entries for a specific user.
- **Returns**: Array of entries.

### `POST /api/journal/analyze`
Send text to the Gemini LLM for analysis.
- **Payload**: `{ "text": "..." }`
- **Returns**: `{ "emotion": "calm", "keywords": ["peace"], "summary": "User is feeling peaceful." }`

### `GET /api/journal/insights/:userId`
Fetch aggregated insights for a specific user.
- **Returns**: `{ "totalEntries": 8, "topEmotion": "calm", "mostUsedAmbience": "forest", "recentKeywords": ["focus"] }`
