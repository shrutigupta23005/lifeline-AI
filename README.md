# LifeLine AI — AI-Powered Productivity Companion

> **The Last-Minute Life Saver**: An intelligent productivity companion that proactively helps users plan, prioritize, and complete tasks before deadlines are missed. Powered by Google Gemini AI.

![LifeLine AI](https://img.shields.io/badge/Powered%20by-Google%20Gemini-blue)
![Node.js](https://img.shields.io/badge/Node.js-20+-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 🌟 Key Features

| Feature | Description |
|---------|-------------|
| **🤖 AI Task Prioritization** | Gemini AI analyzes your tasks considering deadlines, importance, effort, and dependencies to optimally reorder your to-do list |
| **📅 AI Scheduling Assistant** | Generates optimized daily schedules with breaks and buffer time |
| **🧩 Autonomous Task Planning** | Break down complex goals into milestones and actionable sub-tasks with AI-suggested deadlines |
| **💬 AI Productivity Coach** | Multi-turn conversational assistant that knows your tasks and gives personalized advice |
| **🎤 Voice-Enabled Input** | Add tasks and chat with AI using your voice via the Web Speech API |
| **⏰ Context-Aware Reminders** | Smart browser notifications based on deadline urgency |
| **🔥 Habit & Goal Tracking** | Track daily habits with streaks, weekly check-ins, and GitHub-style activity heatmaps |
| **📊 Productivity Score** | Visual completion rate tracking with circular progress indicator |
| **📆 Calendar Integration** | Monthly calendar view with priority-colored task indicators |
| **🧠 Natural Language Task Creation** | Describe tasks in plain text and AI auto-fills title, priority, category, and due date |

---

## 🛠️ Technologies Used

### Google Technologies
- **Google Gemini API** (`@google/genai`) — Core AI engine for all intelligent features
- **Google Cloud Run** — Serverless container deployment
- **Google Cloud Build** — Automated Docker builds during deployment

### Other Technologies
- **Node.js + Express** — Backend API server
- **Vite** — Frontend build tool
- **Vanilla JavaScript** — No framework overhead, pure JS
- **Web Speech API** — Browser-native voice recognition
- **Browser Notification API** — Desktop notifications
- **localStorage** — Client-side data persistence

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- A Google Gemini API key ([Get one free](https://aistudio.google.com/app/apikey))

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/lifeline-ai.git
   cd lifeline-ai
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env and add your GEMINI_API_KEY
   ```

4. **Build the frontend**
   ```bash
   npm run build:client
   ```

5. **Start the server**
   ```bash
   npm start
   ```

6. **Open** http://localhost:3000

### Development Mode (with hot reload)

In one terminal:
```bash
cd client && npm run dev
```

In another terminal:
```bash
npm run dev
```

---

## ☁️ Deploying to Google Cloud Run

### Prerequisites
- [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) installed and authenticated
- A Google Cloud project with billing enabled

### Deploy

```bash
# Set your project
gcloud config set project YOUR_PROJECT_ID

# Deploy with Gemini API key as environment variable
gcloud run deploy lifeline-ai \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=your_api_key_here"
```

The deployment will:
1. Build the Docker image using Cloud Build
2. Push it to Artifact Registry
3. Deploy to Cloud Run
4. Return a public HTTPS URL

---

## 📁 Project Structure

```
lifeline-ai/
├── server.js              # Express server (API + static file serving)
├── package.json           # Backend dependencies
├── Dockerfile             # Multi-stage Docker build for Cloud Run
├── .env.example           # Environment variable template
├── lib/
│   └── gemini.js          # Google Gemini API client wrapper
├── routes/
│   └── ai.js              # AI API endpoints (6 endpoints)
└── client/
    ├── index.html          # App shell (SPA)
    ├── style.css           # Complete CSS design system
    ├── vite.config.js      # Vite build configuration
    ├── package.json        # Frontend dev dependencies
    └── js/
        ├── app.js          # Main controller, router, state
        ├── api.js          # Backend API client
        ├── voice.js        # Web Speech API module
        ├── notifications.js # Browser Notification module
        └── views/
            ├── dashboard.js  # Dashboard with AI insights
            ├── tasks.js      # Task management
            ├── calendar.js   # Monthly calendar
            ├── habits.js     # Habit tracking
            └── assistant.js  # AI chat assistant
```

---

## 🎨 Design

- **Dark-mode glassmorphism UI** with backdrop blur effects
- **Accent gradient** from Indigo (#6366f1) to Cyan (#06b6d4)
- **Inter** font family for clean, modern typography
- **Micro-animations** throughout: hover lifts, pulsing indicators, smooth transitions
- **Fully responsive** layout with mobile sidebar

---

## 📄 License

MIT License — Built for the BlockseBlock Hackathon 2026
