const API_BASE_URL = 'http://localhost:3001/api/journal';

export const saveJournalEntry = async (entry) => {
    const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
    });
    if (!response.ok) throw new Error('Failed to save entry');
    return response.json();
};

export const getJournalEntries = async (userId) => {
    const response = await fetch(`${API_BASE_URL}/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch entries');
    return response.json();
};

export const analyzeJournalText = async (text) => {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error('Failed to analyze text');
    return response.json();
};

export const getJournalInsights = async (userId) => {
    const response = await fetch(`${API_BASE_URL}/insights/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch insights');
    return response.json();
};
