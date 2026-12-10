

require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.MODEL || 'claude-sonnet-5-5';
const MAX_LENGTH = 4000; // max characters allowed in the input

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const instructions = {
  explain:
    'You are a friendly teacher. Explain the topic given by the student in simple language with one easy example.',
  summary:
    'Summarize the notes given by the student in short bullet points. Keep only the important things.',
  quiz:
    'Create 5 multiple choice questions (4 options each) from the text given by the student. Write the correct answers at the end.'
};

app.post('/api/ask', async (req, res) => {
  const mode = req.body.mode;
  const text = (req.body.text || '').trim();

  
  if (!instructions[mode]) {
    return res.status(400).json({ error: 'Invalid mode selected.' });
  }
  if (text === '') {
    return res.status(400).json({ error: 'Please type something first.' });
  }
  if (text.length > MAX_LENGTH) {
    return res.status(400).json({ error: 'Text is too long (max ' + MAX_LENGTH + ' characters).' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('API key missing in .env file');
    return res.status(500).json({ error: 'Server is not set up properly.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        system: instructions[mode],
        messages: [{ role: 'user', content: text }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      // print full error in terminal only, user gets a simple message
      console.log('API error:', response.status, data);
      return res.status(502).json({ error: 'AI service is not responding right now. Try again later.' });
    }

    const answer = data.content && data.content[0] ? data.content[0].text : '';

    if (!answer) {
      return res.status(502).json({ error: 'The AI sent an empty answer. Please try again.' });
    }

    res.json({ answer: answer });
  } catch (err) {
    console.log('Server error:', err.message);
    res.status(500).json({ error: 'Something went wrong. Check your internet and try again.' });
  }
});

app.listen(PORT, () => {
  console.log('Study Buddy running on http://localhost:' + PORT);
});
