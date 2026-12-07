export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Methode non autorisee' });
  }
  try {
    const { prompt } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Cle API manquante' });
    if (!prompt) return res.status(400).json({ error: 'Decris ton image' });

    const models = ['gemini-2.5-flash-image', 'gemini-3.5-flash-image'];
    let lastError = '';

    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
        })
      });
      const data = await r.json();
      if (data.error) { lastError = data.error.message; continue; }
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        if (p.inlineData?.data) {
          return res.status(200).json({ image: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` });
        }
      }
    }
    return res.status(500).json({ error: 'Google: ' + lastError });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
