# Project Description — LifeLine AI

## 🚀 Project Name
**LifeLine AI — AI-Powered Productivity Companion**

---

## 🎯 Tagline
*The Last-Minute Life Saver*: An intelligent productivity companion that proactively helps users plan, prioritize, and complete tasks before deadlines are missed.

---

## ⚡ Problem Statement
Traditional to-do list applications are passive databases. They hold your tasks but do nothing to help you plan, fight procrastination, or manage your time. When deadlines pile up, users experience cognitive overload trying to decide what to do first, leading to skipped habits, missed deadlines, and eventual burnout.

---

## 💡 The Solution
**LifeLine AI** is a proactive, intelligent productivity companion that turns a chaotic to-do list into a structured daily execution plan. By combining the conversational and analytical reasoning capabilities of the **Google Gemini API** with the secure, real-time database capabilities of **Google Firebase**, LifeLine AI actively assists the user in structuring their work, building habits, and getting coached in real-time.

---

## 🌟 Key Features

### 1. 🤖 AI Task Prioritization & Scheduling
* **AI Prioritize**: Uses Gemini AI to analyze deadlines, task duration, priority ratings, and effort levels to reorder tasks into an optimal execution list.
* **AI Daily Schedule**: Automatically divides the user's day into scheduled blocks, including designated work intervals, buffer slots, and breaks (e.g. coffee, stretch) customized to their shift hours.

### 2. 🧩 Autonomous Task Planning
* Describe a complex goal in natural language (e.g., "Launch my web app by Friday") and Gemini AI breaks it down into structured milestones and actionable sub-tasks with estimated durations.

### 3. 💬 AI Productivity Coach
* A multi-turn conversational coach. The assistant knows the user's current tasks and completion rates, giving highly personalized time management advice, motivational boosts, and workflow adjustments.

### 4. 🔥 Habit & Goal Tracker
* Track daily habits (like exercise, reading, or drinking water) with daily check-ins, active streaks, and a GitHub-style annual activity heatmap showing productivity consistency.

### 5. 🎤 Voice-Enabled Input & AI Parsing
* Add tasks using your voice via the Web Speech API. Natural language task parsing automatically extracts due dates, priorities, categories, and duration from statements (e.g. "Draft proposal for work tomorrow morning high priority").

### 6. ☁️ Google Firebase Cloud Sync (Google Database)
* **Secure Login**: Sign up or log in using email/password or official **Google Sign-In**.
* **Cloud Database**: Synchronizes all tasks, habits, and user configuration details to **Google Firebase Firestore** in real-time.
* **Local-to-Cloud Migration**: Automatically migrates any offline/demo mode data to the cloud upon the user's first login.
* **Gemini API Key Fallback**: Allows users to enter their own Gemini API key in the browser settings, storing it locally in `localStorage` and sending it via request headers.

---

## 🛠️ Technology Stack
* **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom Glassmorphism design system), Vanilla ES6+ JavaScript.
* **Build Tool**: Vite (Configured with parent-directory environment loading).
* **Backend Server**: Node.js, Express.js.
* **AI Engine**: Google Gemini API (`@google/genai` Node SDK, model: `gemini-2.0-flash`).
* **Database & Auth**: Google Firebase (Authentication & Cloud Firestore).
* **Browser APIs**: Web Speech API (Voice recognition), Notification API, LocalStorage.
