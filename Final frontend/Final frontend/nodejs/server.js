const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Helper function to retry request with exponential backoff
const retryRequest = async (userMessage, retries = 3, delay = 1000) => {
  try {
    const response = await axios.post(
      'https://api.openai.com/v1/completions',
      {
        model: 'text-davinci-003',
        prompt: userMessage,
        max_tokens: 150,
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `your code here`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data.choices[0].text.trim(); // Return the bot's reply
  } catch (error) {
    if (error.response && error.response.status === 429 && retries > 0) {
      // If the error is a 429 (Too Many Requests), retry after delay
      console.log('Rate limit exceeded, retrying...');
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryRequest(userMessage, retries - 1, delay * 2); // Exponential backoff
    } else {
      console.error('Error:', error);
      throw new Error('Failed to process the message');
    }
  }
};

app.post('/chat', async (req, res) => {
  const userMessage = req.body.message;

  try {
    const botReply = await retryRequest(userMessage); // Call retry function
    res.json({ message: botReply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process the message' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
