import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// ES module equivalents for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
}));
app.use(cors());
app.use(express.json());

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// API routes
app.post('/api/save-text', (req, res) => {
  const { text } = req.body;
  
  if (!text) {
    return res.status(400).json({ success: false, message: 'No text provided' });
  }
  
  try {
    // Save to a file
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const filename = `text-${timestamp}.txt`;
    const filepath = path.join(dataDir, filename);
    
    fs.writeFileSync(filepath, text);
    
    res.json({ 
      success: true, 
      message: 'Text saved successfully',
      filename: filename
    });
  } catch (error) {
    console.error('Error saving text:', error);
    res.status(500).json({ success: false, message: 'Error saving text' });
  }
});

app.get('/api/get-texts', (req, res) => {
  try {
    if (!fs.existsSync(dataDir)) {
      return res.json({ success: true, texts: [] });
    }
    
    const files = fs.readdirSync(dataDir);
    const textFiles = files.filter(file => file.endsWith('.txt'));
    
    const texts = textFiles.map(filename => {
      const content = fs.readFileSync(path.join(dataDir, filename), 'utf8');
      const stats = fs.statSync(path.join(dataDir, filename));
      return {
        filename,
        content,
        created: stats.birthtime
      };
    });
    
    res.json({ success: true, texts });
  } catch (error) {
    console.error('Error reading texts:', error);
    res.status(500).json({ success: false, message: 'Error reading texts' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Serve static files from the React build (if it exists)
const clientBuildPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  
  // Handle client routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
} else {
  // If no client build exists, just provide API
  app.get('/', (req, res) => {
    res.json({ 
      message: 'Voice to Text API Server', 
      endpoints: {
        health: '/api/health',
        saveText: 'POST /api/save-text',
        getTexts: 'GET /api/get-texts'
      }
    });
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});