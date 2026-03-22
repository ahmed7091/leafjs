const express = require("express");
const fs = require("fs").promises;
const path = require("path");
const cors = require("cors");

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["*"],
    allowedHeaders: ["*"],
  }),
);

let port = 5000; // Default port
const BASE_DIR = __dirname;
const DB_PATH = path.join(BASE_DIR, "db.json");

async function readDb() {
  try {
    const data = await fs.readFile(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    throw new Error("Failed to read database");
  }
}

async function writeDb(content) {
  try {
    await fs.writeFile(DB_PATH, JSON.stringify(content, null, 2), "utf-8");
  } catch (err) {
    throw new Error("Failed to write database");
  }
}

// POST "/port"
app.post("/port", (req, res) => {
  if (typeof req.body != "number") {
    res.status(400).json({ detail: `Invalid port: ${req.body}` });
  }
  port = req.body;
});

// GET "/"
app.get("/", async (req, res) => {
  try {
    const data = await readDb();
    res.json(data);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// POST "/"
app.post("/", async (req, res) => {
  try {
    const field = req.body;
    const content = await readDb();

    if (typeof field !== "object" || Array.isArray(field)) {
      return res.status(400).json({
        detail: `Invalid structure: \n${JSON.stringify(field)}`,
      });
    }

    for (let key in field) {
      if (key in content) {
        return res.status(400).json({
          detail: `field key already exists: ${key}`,
        });
      }
    }

    Object.assign(content, field);

    const decodedContent = {};
    for (let [key, value] of Object.entries(content)) {
      decodedContent[decodeURIComponent(String(key))] = decodeURIComponent(
        String(value),
      );
    }

    await writeDb(decodedContent);
    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// DELETE "/:field"
app.delete("/:field", async (req, res) => {
  try {
    const field = req.params.field;
    const content = await readDb();

    if (!(field in content)) {
      return res.status(404).json({
        detail: `No field found in database: ${field}`,
      });
    }

    if (Object.keys(content).length < 1) {
      return res.sendStatus(200);
    }

    delete content[field];
    await writeDb(content);

    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// GET "/:item"
app.get("/:item", async (req, res) => {
  try {
    const item = req.params.item;
    const content = await readDb();

    if (!(item in content)) {
      return res.status(404).json({
        detail: `No field found: ${item}`,
      });
    }

    res.json(content[item]);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// PUT "/:key"
app.put("/:key", async (req, res) => {
  try {
    const key = req.params.key;
    const value = req.body;
    const content = await readDb();

    if (!(key in content)) {
      return res.status(404).json({
        detail: `No field found: ${key}`,
      });
    }

    content[key] = value.value;
    await writeDb(content);

    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
