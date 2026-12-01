const { getOpenAIClient, getModelName } = require('./ai-client');

async function embedTexts(texts, batchSize = 20) {
  const client = await getOpenAIClient();
  const model = getModelName('embedding');
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (text) => {
        const response = await client.embeddings.create({ model, input: text });
        return response.data[0].embedding;
      })
    );
    allEmbeddings.push(...batchResults);
  }

  return allEmbeddings;
}

module.exports = { embedTexts };
