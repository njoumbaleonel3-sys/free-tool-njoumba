export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ text: 'Methode non autorisee' });
  }
  try {
    const { prompt } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ text: 'Erreur: Cle API Gemini manquante sur Vercel.' });
    }
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + apiKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt || 'Bonjour' }] }]
      })
    });
    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Desole, Gemini n a pas repondu.';
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ text: 'Erreur de connexion a Gemini. Reessaie.' });
  }
}
