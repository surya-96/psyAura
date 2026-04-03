# AI Companion - Emotional Support Chatbot

An AI-powered companion designed to provide emotional support for teenagers facing stress and depression. The system combines fine-tuned emotion detection with empathetic AI responses.

## 🚀 Features

- **Emotion Detection**: Uses fine-tuned DistilBERT model to detect 27 different emotions
- **Empathetic AI Responses**: Generates context-aware responses using Ollama LLM
- **Crisis Detection**: Automatically detects crisis situations and provides safety resources
- **Real-time Chat Interface**: Modern React frontend with emotion visualization
- **Dual Database Architecture**: PostgreSQL for structured data, MongoDB for unstructured data
- **User Analytics**: Track emotional patterns and conversation history

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │   FastAPI Backend│    │   Databases     │
│                 │    │                 │    │                 │
│ • Chat Interface│◄──►│ • Emotion       │◄──►│ • PostgreSQL   │
│ • Emotion Display│    │   Detection     │    │ • MongoDB      │
│ • Real-time UI  │    │ • AI Chat       │    │                 │
└─────────────────┘    │ • Crisis Alert  │    └─────────────────┘
                       └─────────────────┘
```

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- PostgreSQL 12+
- MongoDB 4.4+
- Ollama (for local LLM inference)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ai-companion
```

### 2. Backend Setup

#### Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

#### Environment Configuration

Copy the example environment file and configure your database settings:

```bash
cp env_example.txt .env
```

Edit `.env` with your database credentials:

```env
# Database Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
POSTGRES_DB=ai_companion

MONGO_URI=mongodb://localhost:27017
MONGO_DB=ai_companion

# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama2
```

#### Database Setup

**PostgreSQL:**
```bash
# Create database
createdb ai_companion

# Run setup script
psql -d ai_companion -f ../database/setup_postgres.sql
```

**MongoDB:**
```bash
# Install MongoDB driver
npm install mongodb

# Run setup script
node ../database/setup_mongodb.js
```

#### Start the Backend

```bash
cd backend
python main.py
```

The API will be available at `http://localhost:8000`

### 3. Frontend Setup

#### Install Dependencies

```bash
cd frontend
npm install
```

#### Start Development Server

```bash
npm start
```

The frontend will be available at `http://localhost:3000`

### 4. Ollama Setup

#### Install Ollama

Download and install Ollama from [https://ollama.ai](https://ollama.ai)

#### Pull a Model

```bash
# Pull Llama2 (recommended)
ollama pull llama2

# Or pull other models
ollama pull mistral
ollama pull codellama
```

#### Start Ollama Service

```bash
ollama serve
```

## 🔧 Configuration

### Model Path

Update the model path in `backend/emotion_predictor.py` if your DistilBERT model is located elsewhere:

```python
def __init__(self, model_path: str = "../distilbert-goemotions"):
```

### Emotion Labels

The system supports 27 emotions from the GoEmotions dataset. You can modify the emotion list in `backend/emotion_predictor.py`:

```python
self.emotion_labels = [
    "admiration", "amusement", "anger", "annoyance", "approval", "caring",
    "confusion", "curiosity", "desire", "disappointment", "disapproval",
    "disgust", "embarrassment", "excitement", "fear", "gratitude", "grief",
    "joy", "love", "nervousness", "optimism", "pride", "realization",
    "relief", "remorse", "sadness", "surprise", "neutral"
]
```

### Crisis Detection

Configure crisis emotions in `backend/main.py`:

```python
crisis_emotions = ["suicidal", "despair", "hopelessness"]
```

## 🚀 Usage

### 1. Start All Services

```bash
# Terminal 1: Start Ollama
ollama serve

# Terminal 2: Start Backend
cd backend
python main.py

# Terminal 3: Start Frontend
cd frontend
npm start
```

### 2. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### 3. Test the System

1. Open the chat interface
2. Type a message like "I feel so lonely today"
3. The system will:
   - Detect the emotion (loneliness)
   - Generate an empathetic response
   - Display the emotion tag
   - Store the conversation

## 📊 API Endpoints

### POST `/chat`
Main chat endpoint that combines emotion detection and AI response.

**Request:**
```json
{
  "user_id": "user123",
  "message": "I feel so lonely"
}
```

**Response:**
```json
{
  "emotion": "loneliness",
  "response": "I'm really sorry you're feeling lonely...",
  "safety_message": null,
  "timestamp": "2024-01-15T10:30:00"
}
```

### POST `/predict_emotion`
Predict emotion from text input.

### GET `/user_history/{user_id}`
Get conversation history for a specific user.

## 🗄️ Database Schema

### PostgreSQL Tables

- **users**: User information and activity tracking
- **conversations**: Chat conversations with emotions and responses
- **emotion_predictions**: Individual emotion detection results
- **journal_entries**: Longer text entries with metadata

### MongoDB Collections

- **journal_entries**: Unstructured journal data
- **text_analysis**: Detailed text analysis results
- **user_sessions**: User session tracking

## 🔒 Security Features

- **Crisis Detection**: Automatic detection of crisis situations
- **Safety Messages**: Immediate crisis resources and helpline information
- **Data Privacy**: User data is stored locally and securely
- **Input Validation**: All user inputs are validated and sanitized

## 🧪 Testing

### Backend Testing

```bash
cd backend
python -m pytest tests/
```

### Frontend Testing

```bash
cd frontend
npm test
```

### Manual Testing

1. Test emotion detection with various inputs
2. Verify crisis detection triggers safety messages
3. Check database storage and retrieval
4. Test frontend responsiveness and UI components

## 🐛 Troubleshooting

### Common Issues

1. **Model Loading Error**
   - Verify the DistilBERT model path is correct
   - Check if all model files are present

2. **Database Connection Error**
   - Verify PostgreSQL and MongoDB are running
   - Check connection credentials in `.env`

3. **Ollama Connection Error**
   - Ensure Ollama service is running
   - Verify the model is downloaded (`ollama list`)

4. **Frontend Build Error**
   - Clear node_modules and reinstall: `rm -rf node_modules && npm install`
   - Check Node.js version compatibility

### Logs

Check backend logs for detailed error information:
```bash
cd backend
python main.py --log-level debug
```

## 📈 Performance Optimization

- **Model Caching**: DistilBERT model is loaded once and cached
- **Database Indexing**: Optimized indexes for fast queries
- **Connection Pooling**: PostgreSQL connection pooling for better performance
- **Async Operations**: Non-blocking async operations throughout the backend

## 🔮 Future Enhancements

- [ ] Multi-language support
- [ ] Voice input/output
- [ ] Advanced analytics dashboard
- [ ] Integration with professional mental health services
- [ ] Mobile app development
- [ ] Group therapy sessions
- [ ] Progress tracking and goal setting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

This AI companion is designed to provide emotional support and should not replace professional mental health care. If you're experiencing a mental health crisis, please contact emergency services or a mental health professional immediately.

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the API documentation at `/docs`

---

**Built with ❤️ for mental health support**
