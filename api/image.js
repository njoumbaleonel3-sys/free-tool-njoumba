// api/image.js - Njoumba Free Tool
// 1. Si tu envoies juste {prompt} -> il CREE une image
// 2. Si tu envoies {prompt, image} -> il MODIFIE ta photo en gardant ton visage

export default async function handler(req, res) {
  // On autorise seulement POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Utilise POST' });
  }

  try {
    const { prompt, image } = req.body || {};
    const text = (prompt || 'Beautiful photo').toString();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY manquant dans Vercel' });
    }

    // --- Préparer les parties à envoyer à Gemini ---
    // Gemini Nano Banana = gemini-2.5-flash-image
    // C'est lui qui sait modifier une photo en gardant le visage
    const parts = [];

    // 1. Si l'utilisateur a envoyé une photo (Modifier Ma Photo)
    if (image) {
      // image arrive comme "data:image/jpeg;base64,...."
      // On enlève le début "data:image/jpeg;base64,"
      let base64 = image;
      let mimeType = 'image/jpeg';
      if (image.includes(',')) {
        const head = image.split(',')[0]; // ex: data:image/png;base64
        if (head.includes('image/png')) mimeType = 'image/png';
        if (head.includes('image/webp')) mimeType = 'image/webp';
        base64 = image.split(',')[1];
      }
      parts.push({
        inlineData: { mimeType: mimeType, data: base64 }
      });
      // Consigne très stricte : garder le même visage
      parts.push({
        text: 'Edit this photo. KEEP EXACTLY the same person, same face, same identity, same skin, do not change the person. Only change what is asked: ' + text + '. Result must be a realistic photo, high quality, 8k, sharp face.'
      });
    } else {
      // 2. Si pas de photo (Créer une photo / Illustration en secours)
      parts.push({
        text: 'Generate a realistic photo: ' + text + ', ultra high quality, detailed, creative, professional, 8k, masterpiece, sharp face, real person.'
      });
    }

    // --- Appel à Gemini ---
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=' + apiKey;

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: parts }],
        generationConfig: { responseModalities: ['IMAGE'] }
      })
    });

    const data = await r.json();

    // Si Gemini refuse, on le dit
    if (!r.ok) {
      console.log('Gemini erreur:', JSON.stringify(data).slice(0, 500));
      return res.status(500).json({ error: data?.error?.message || 'Gemini indisponible' });
    }

    // Chercher l'image dans la réponse
    const candidates = data.candidates || [];
    for (const c of candidates) {
      const p = c.content?.parts || [];
      for (const part of p) {
        if (part.inlineData && part.inlineData.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          // On renvoie en data URL, le site l'affiche direct
          return res.status(200).json({
            image: 'data:' + mime + ';base64,' + part.inlineData.data
          });
        }
      }
    }

    return res.status(500).json({ error: 'Gemini n’a pas renvoyé d’image, réessaie.' });

  } catch (e) {
    console.log('api/image erreur:', e.message);
    return res.status(500).json({ error: 'Erreur serveur image: ' + e.message });
  }
}
