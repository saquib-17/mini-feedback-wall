# Mini Feedback Wall with Username

A tiny full-stack web app where users can post short feedback messages with their username and see them appear instantly in real-time.

## Tech Stack
- Frontend: HTML, CSS, JavaScript (Fetch API)
- Backend: Node.js + Express
- Database: MongoDB (Mongoose)
- Live updates: Fetch-based polling (no WebSockets)

## Project Structure
```
mini-feedback-wall/
 ├── backend/
 │   ├── server.js
 │   ├── models/Feedback.js
 │   ├── routes/feedbackRoutes.js
 │   ├── package.json
 │   └── .env
 └── frontend/
     ├── index.html
     ├── style.css
     └── script.js
```

## Step-by-step Setup

1) Start MongoDB
- Make sure MongoDB is running locally, or have a connection string ready.

2) Install backend dependencies
```bash
cd mini-feedback-wall/backend
npm install
```

3) Configure environment
- Copy `mini-feedback-wall/backend/.env` and update values if needed.
  - `MONGO_URI`: your MongoDB URI (defaults to local)
  - `PORT`: backend port (default 4000)
  - `FRONTEND_ORIGIN`: allowed CORS origin (e.g., http://localhost:5500 or *)

4) Run the backend server
```bash
npm run dev
# or: npm start
```
- The server will listen on `http://localhost:4000` by default.

5) Open the frontend
- Option A (recommended): serve `frontend` via a simple static server (avoids CORS issues)
  - Using VS Code Live Server or:
  ```bash
  # from the project root (requires Python)
  cd mini-feedback-wall/frontend
  python -m http.server 5500
  ```
  - Then open `http://localhost:5500` in your browser.
- Option B: open `frontend/index.html` directly in your browser (file://). If you do this, ensure `FRONTEND_ORIGIN=*` in the backend `.env`.

6) Configure frontend to talk to backend (if needed)
- The frontend defaults to `http://localhost:4000`. To change it at runtime, open the browser console and run:
```js
localStorage.setItem('BACKEND_URL', 'http://localhost:4000');
location.reload();
```

7) (Admin features removed in this build)

## Usage
- Enter a username and feedback, click Post.
- New feedback appears for all clients via periodic Fetch polling.

## Scripts (backend)
- `npm run dev` — start server with nodemon
- `npm start` — start server

## Notes
- Rate limiting, auth, and validation are minimal for demo purposes.
- Live updates implemented with short polling to `/api/feedbacks/latest?since=<timestamp>`.
- No admin or delete endpoints are exposed in this build.


