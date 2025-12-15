const express = require('express');
const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');

const app = express();
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, 'recipes.json');

app.use(express.json());
app.use(express.static(__dirname));

async function ensureDataFile() {
  try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    await fsp.access(DATA_FILE);
  } catch {
    await fsp.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

async function readRecipes() {
  await ensureDataFile();
  const raw = await fsp.readFile(DATA_FILE, 'utf8');
  try {
    return JSON.parse(raw || '[]');
  } catch (e) {
    return [];
  }
}

async function writeRecipes(recipes) {
  await fsp.writeFile(DATA_FILE, JSON.stringify(recipes, null, 2), 'utf8');
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/recipes', async (req, res) => {
  try {
    const recipes = await readRecipes();
    res.json(recipes);
  } catch (e) {
    res.status(500).send('Error llegint el fitxer de receptes.');
  }
});

app.post('/recipes', async (req, res) => {
  try {
    const { title, ingredients, steps } = req.body || {};

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'El camp title és obligatori.' });
    }

    const normIngredients = Array.isArray(ingredients)
      ? ingredients.filter(Boolean)
      : typeof ingredients === 'string'
        ? ingredients.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
        : [];

    const normSteps = Array.isArray(steps)
      ? steps.filter(Boolean)
      : typeof steps === 'string'
        ? steps.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
        : [];

    const recipes = await readRecipes();
    const nextId = recipes.length ? Math.max(...recipes.map(r => r.id || 0)) + 1 : 1;

    const newRecipe = { id: nextId, title: title.trim(), ingredients: normIngredients, steps: normSteps };
    recipes.push(newRecipe);
    await writeRecipes(recipes);

    res.status(201).json(newRecipe);
  } catch (e) {
    res.status(500).send('Error escrivint al fitxer de receptes.');
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor de receptes a http://localhost:${PORT}`);
})
