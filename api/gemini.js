export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ text: 'Methode non autorisee' });
  }
  try {
    const { prompt } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ text: 'Erreur: Cle API manquante sur Vercel.' });
    }
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt || 'Bonjour' }] }]
      })
    });
    const data = await r.json();
    if (data.error) {
      return res.status(500).json({ text: 'Erreur Google: ' + data.error.message });
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return res.status(500).json({ text: 'Gemini a repondu vide. Reessaie.' });
    }
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ text: 'Erreur de connexion: ' + e.message });
  }
}
