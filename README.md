# SmartJob — AI Career Prep Generator

An AI-powered placement prep tool built for Indian engineering students preparing for campus placements. Enter a target role and get a complete, personalized prep plan — powered by Google's Gemini API.

**Live demo:** [smartjob-psi.vercel.app](https://smartjob-psi.vercel.app)


**Companion project:** [Tech Job Market Analytics Dashboard](https://github.com/Prakash-365code/tech-job-market-dashboard)

## Why this project

My first project, the **Tech Job Market Analytics Dashboard**, analyzed 5,758 real tech job postings to identify which skills the market actually demands. SmartJob is the natural next step: it turns that market awareness into a **personalized, actionable prep plan** — so students don't just know *what* skills are in demand, they get a concrete path to *build* them.

## Features

- 🎯 **AI-generated milestone roadmap** — 4-6 week-by-week phases grouped into 4 milestones (Core Concepts → Build & Practice → Mock Interviews → Apply & Track), each with skill levels and checkable tasks
- 📊 **Market insights panel** — demand level, fresher/experienced salary estimates, and top hiring companies for the role
- 🔥 **Daily Challenge** — one DSA, one aptitude, and one communication question per day, cached locally so it stays consistent throughout the day
- 🎓 **Certification tracker** — domain-relevant certifications with completion tracking
- 📈 **Skill Progress Dashboard** — live progress bars per skill based on completed tasks
- 🧠 **10-question mock quiz** with instant scoring
- 🏆 **Readiness Score** — a weighted score (quiz + task completion + certifications) with a job-readiness level after each quiz
- 🛠️ Curated **project and internship suggestions**, HR interview questions, and links to prep platforms (LeetCode, GeeksforGeeks, HackerRank, Internshala, and more)

## Tech Stack

- **React 19** + **Vite** — frontend framework and build tooling
- **Tailwind CSS v4** — utility-first styling
- **Google Gemini API** (`gemini-flash-latest`) — structured JSON generation via `responseSchema`
- **Vercel** — deployment

## How it works

SmartJob sends a single structured prompt to Gemini per role, requesting a strict JSON schema covering the roadmap, market insights, certifications, daily challenge, and quiz. This keeps the app to one API call per generation while guaranteeing consistent, parseable output — no manual text parsing required.

## Running locally

```bash
git clone https://github.com/Prakash-365code/smartjob.git
cd smartjob
npm install
```

Create a `.env` file in the root with your own [Gemini API key](https://aistudio.google.com/apikey):
```
VITE_GEMINI_API_KEY=your_key_here
```

```bash
npm run dev
```

## Author

**Prakash T**
Final-year B.Tech IT, Panimalar Engineering College, Chennai
[https://www.linkedin.com/in/prakash-t-166493315/] · [GitHub](https://github.com/Prakash-365code)