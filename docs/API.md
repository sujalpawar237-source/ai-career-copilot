# AI Career Copilot API Documentation

Base URL: `/api` in development through the Vite proxy, or `https://your-backend/api` in production.

## Health

### GET /api/health

Returns service status without authentication.

```json
{ "status": "ok", "service": "AI Career Copilot API" }
```

## Authentication

All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require:

```http
Authorization: Bearer <JWT>
```

### POST /api/auth/register

Create an account.

Request:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "minimum-8-characters"
}
```

Response `201`:

```json
{
  "token": "jwt-token",
  "user": { "id": "...", "name": "Ada Lovelace", "email": "ada@example.com" }
}
```

### POST /api/auth/login

Request:

```json
{ "email": "ada@example.com", "password": "password" }
```

Response `200` returns `token` and `user`.

### GET /api/auth/me and GET /api/users/me

Return the authenticated user's safe profile.

### PUT /api/users/profile

Update profile fields:

```json
{
  "name": "Ada Lovelace",
  "targetRole": "Full Stack Developer",
  "experienceLevel": "junior",
  "preferredLocations": ["Bengaluru", "Remote"],
  "skills": ["React", "Node.js"],
  "bio": "Final year student..."
}
```

Allowed `experienceLevel` values: `fresher`, `junior`, `mid`, `senior`, `unspecified`.

## Dashboard

### GET /api/dashboard

Returns aggregate statistics for the authenticated user:

- `stats.resumesAnalyzed`
- `stats.averageCompatibilityScore`
- `stats.jobDescriptionsAnalyzed`
- `stats.analysesByType`
- `mostMatchedSkills`
- `missingSkills`
- `scoreTrend`
- `recentAnalyses`
- `recentInterviews`
- `interviewProgress`

## Resumes

### POST /api/resumes

Multipart upload. Field name must be `file`. Optional field `title`.

Accepted type: PDF only. Default max size: 5MB.

Response `201`:

```json
{
  "resume": {
    "id": "...",
    "title": "resume.pdf",
    "originalName": "resume.pdf",
    "wordCount": 650,
    "textPreview": "...",
    "extractionStatus": "completed"
  }
}
```

### GET /api/resumes

List the current user's resumes. Extracted full text is not included in list responses.

### GET /api/resumes/:id

Get one resume. Includes `extractedText` for the owner only.

### DELETE /api/resumes/:id

Delete a resume, its uploaded file, and related analyses.

### POST /api/resumes/:id/analyze

Run Gemini resume analysis. Returns a saved `ResumeAnalysis` with `analysisType: resume_analysis`.

Important: `compatibilityScore` is an AI estimate, not a guaranteed commercial ATS score.

### POST /api/resumes/:id/improve

Generate improved resume content.

Request:

```json
{
  "section": "all",
  "targetRole": "Frontend Developer",
  "jobId": "optional-job-object-id"
}
```

Allowed sections: `all`, `summary`, `experience`, `projects`, `skills`.

## Job descriptions

### POST /api/jobs

Create a job description.

```json
{
  "title": "Junior Full Stack Developer",
  "company": "Example Pvt Ltd",
  "location": "Bengaluru / Remote",
  "description": "Full job description text..."
}
```

### GET /api/jobs

List current user's job descriptions.

### GET /api/jobs/:id

Get one job description.

### PUT /api/jobs/:id

Update title, company, location, or description.

### DELETE /api/jobs/:id

Delete a job and related analyses.

### POST /api/jobs/:id/match

Match the selected or latest resume against this job.

Request body is optional:

```json
{ "resumeId": "optional-resume-object-id" }
```

Returns a saved `ResumeAnalysis` with `analysisType: job_match`.

If `USE_SEMANTIC_MATCHING=true`, the backend also computes a Gemini embedding similarity score, stores embeddings on the resume/job documents, and returns it as `payload.semanticScore`.

### POST /api/jobs/:id/skill-gap

Generate a skill gap analysis and learning roadmap. Uses the same optional `resumeId` body.

Returns a saved `ResumeAnalysis` with `analysisType: skill_gap`.

## Analyses

### GET /api/analyses

Query parameters:

- `type`: `resume_analysis`, `job_match`, `skill_gap`, or `resume_improvement`
- `resumeId`
- `jobId`
- `limit`: default 50, max 100

### GET /api/analyses/:id

Get one analysis owned by the current user.

## Interview preparation

### POST /api/interviews/generate

Generate interview questions from the latest or selected resume and optional job.

```json
{
  "title": "React interview practice",
  "resumeId": "optional-resume-id",
  "jobId": "optional-job-id",
  "type": "mixed",
  "count": 8
}
```

Allowed types: `technical`, `hr`, `mixed`. Count is clamped to 3-15.

### GET /api/interviews

List interview sessions for the current user.

### GET /api/interviews/:id

Get a session including questions and evaluations.

### PUT /api/interviews/:id/questions/:questionId/answer

Save an answer.

```json
{ "answer": "My answer..." }
```

### POST /api/interviews/:id/evaluate

Evaluate all answered questions using Gemini. Updates `overallScore`, per-question evaluations, and marks the session completed.

### DELETE /api/interviews/:id

Delete a session.

## Career chat

### POST /api/chat

Send a message.

```json
{
  "message": "How do I improve my React resume?",
  "sessionId": "optional-existing-session-id"
}
```

If `sessionId` is omitted, the server returns a new one. The frontend stores it locally.

Response:

```json
{ "sessionId": "...", "reply": "..." }
```

### GET /api/chat/history?sessionId=...

Return chronological chat messages for the current user and session.

### DELETE /api/chat/history?sessionId=...

Clear the current user's messages for a session.

## Error format

Errors generally return:

```json
{ "message": "Human-readable error" }
```

Common statuses:

- `400` validation/client error
- `401` missing/invalid JWT
- `404` resource not found or inaccessible
- `409` duplicate account
- `422` unsupported PDF/extraction issue
- `429` rate limit
- `502` invalid AI response
- `503` missing Gemini configuration or upstream failure
- `500` unexpected server error
