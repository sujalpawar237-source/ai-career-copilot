import { ApiError } from '../utils/apiError.js';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

const requireApiKey = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('replace-with')) {
    throw new ApiError(503, 'Gemini API key is not configured. Add GEMINI_API_KEY to backend/.env.');
  }
  return apiKey;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const extractText = (data) => {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.map((part) => part.text || '').join('').trim();
};

export const parseJsonResponse = (text) => {
  if (!text) throw new ApiError(502, 'Gemini returned an empty response');

  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  }

  const firstBrace = cleaned.search(/[\[{]/);
  const lastBrace = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  if (firstBrace !== -1 && lastBrace > firstBrace) cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new ApiError(502, 'Gemini returned invalid JSON');
  }
};

const callGemini = async (prompt, { json = true, temperature = 0.3, maxOutputTokens = 4096, model } = {}) => {
  const apiKey = requireApiKey();
  const selectedModel = model || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `${GEMINI_BASE_URL}/${selectedModel}:generateContent`;

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(json ? { responseMimeType: 'application/json' } : {})
    }
  };

  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body)
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = data?.error?.message || `Gemini request failed with status ${response.status}`;
        const retryable = response.status === 429 || response.status >= 500;
        lastError = new ApiError(retryable ? 503 : 502, message);
        if (!retryable || attempt === 1) throw lastError;
        await sleep(1200);
        continue;
      }

      const text = extractText(data);
      return json ? parseJsonResponse(text) : text;
    } catch (error) {
      if (error instanceof ApiError && error.status !== 503) throw error;
      lastError = error;
      if (attempt === 1) break;
      await sleep(1200);
    }
  }

  throw lastError instanceof ApiError ? lastError : new ApiError(503, 'Gemini request failed');
};

const asString = (value, fallback = '') => (typeof value === 'string' ? value.trim() : fallback);
const asStringArray = (value, max = 30) =>
  Array.isArray(value) ? value.map((item) => asString(item)).filter(Boolean).slice(0, max) : [];

const asBulletArray = (value, max = 12) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item : asString(item?.bullet || item?.description || item?.text)))
    .filter(Boolean)
    .slice(0, max);
};

const normalizeExperience = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 20).map((item) => {
    if (typeof item === 'string') return { title: '', company: '', bullets: [item] };
    return {
      title: asString(item?.title),
      company: asString(item?.company),
      bullets: asBulletArray(item?.bullets || item?.points)
    };
  }).filter((item) => item.title || item.company || item.bullets.length);

const normalizeProjects = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 20).map((item) => {
    if (typeof item === 'string') return { name: '', description: '', bullets: [item] };
    return {
      name: asString(item?.name || item?.title),
      description: asString(item?.description || item?.summary),
      bullets: asBulletArray(item?.bullets || item?.points)
    };
  }).filter((item) => item.name || item.description || item.bullets.length);

const normalizeNotes = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 20).map((item) => {
    if (typeof item === 'string') return { area: 'General', suggestion: item };
    return { area: asString(item?.area, 'General'), suggestion: asString(item?.suggestion || item?.note || item?.issue) };
  }).filter((item) => item.suggestion);

const normalizeRecommendations = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 20).map((item) => {
    if (typeof item === 'string') return { priority: 'medium', area: 'General', issue: '', suggestion: item, example: '' };
    return {
      priority: ['high', 'medium', 'low'].includes(item?.priority) ? item.priority : 'medium',
      area: asString(item?.area, 'General'),
      issue: asString(item?.issue || item?.problem),
      suggestion: asString(item?.suggestion || item?.recommendation || item?.action),
      example: asString(item?.example)
    };
  }).filter((item) => item.suggestion);

const normalizeSkillGaps = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 30).map((item) => {
    if (typeof item === 'string') return { skill: item, importance: 'required', reason: '', learningResources: [], projectIdeas: [] };
    return {
      skill: asString(item?.skill || item?.name),
      importance: ['required', 'preferred', 'nice_to_have'].includes(item?.importance) ? item.importance : 'required',
      reason: asString(item?.reason || item?.why),
      learningResources: asStringArray(item?.learningResources || item?.resources, 10),
      projectIdeas: asStringArray(item?.projectIdeas || item?.projects, 10)
    };
  }).filter((item) => item.skill);

const normalizeRoadmap = (value) =>
  (Array.isArray(value) ? value : []).slice(0, 12).map((item, index) => {
    if (typeof item === 'string') return { phase: `Phase ${index + 1}`, title: item, duration: '', topics: [], projects: [], resources: [] };
    return {
      phase: asString(item?.phase || item?.title || `Phase ${index + 1}`),
      title: asString(item?.title || item?.phase || `Phase ${index + 1}`),
      duration: asString(item?.duration),
      topics: asStringArray(item?.topics, 20),
      projects: asStringArray(item?.projects || item?.projectIdeas, 20),
      resources: asStringArray(item?.resources || item?.learningResources, 20)
    };
  });

const clampScore = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new ApiError(502, 'AI response did not include a valid compatibility score');
  return Math.max(0, Math.min(100, Math.round(number)));
};

const requireObject = (value, name) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(502, `AI response did not include ${name}`);
  }
  return value;
};

const resumeContext = (resumeText, profile = {}) => `RESUME TEXT:\n${resumeText.slice(0, 30000)}\n\nUSER PROFILE:\n${JSON.stringify(profile)}`;
const jobContext = (job) => `JOB DESCRIPTION:\nTitle: ${job.title || 'Not provided'}\nCompany: ${job.company || 'Not provided'}\nLocation: ${job.location || 'Not provided'}\n\n${(job.description || job.normalizedText || '').slice(0, 30000)}`;

export const analyzeResume = async (resumeText, profile = {}) => {
  const prompt = `You are an expert ATS resume analyst and technical recruiter. Analyze the resume and return ONLY valid JSON.

Use this exact schema:
{
  "summary": "concise overall assessment",
  "compatibilityScore": 0-100,
  "overallAssessment": "2-4 sentence assessment",
  "detected": {
    "name": "", "email": "", "phone": "", "location": "",
    "skills": [], "education": [], "experience": [], "projects": []
  },
  "sectionAnalysis": {
    "contact": {"score": 0-100, "feedback": ""},
    "summary": {"score": 0-100, "feedback": ""},
    "experience": {"score": 0-100, "feedback": ""},
    "education": {"score": 0-100, "feedback": ""},
    "projects": {"score": 0-100, "feedback": ""},
    "skills": {"score": 0-100, "feedback": ""}
  },
  "matchedKeywords": [],
  "missingKeywords": [],
  "weakAreas": [],
  "recommendations": [{"priority":"high|medium|low","area":"","issue":"","suggestion":"","example":""}],
  "atsTips": []
}

Scoring rules: compatibilityScore is YOUR estimated resume quality/ATS readiness score from 0 to 100, not a guaranteed commercial ATS score. Be specific, evidence-based, and conservative. Do not invent qualifications.

${resumeContext(resumeText, profile)}`;

  const result = requireObject(await callGemini(prompt, { temperature: 0.2 }), 'analysis');
  return {
    ...result,
    compatibilityScore: clampScore(result.compatibilityScore ?? result.atsCompatibilityScore),
    summary: asString(result.summary || result.overallAssessment),
    strengths: asStringArray(result.strengths),
    weaknesses: asStringArray(result.weaknesses || result.weakAreas),
    missingSkills: asStringArray(result.missingSkills || result.missingKeywords),
    matchedSkills: asStringArray(result.matchedSkills || result.matchedKeywords),
    recommendations: normalizeRecommendations(result.recommendations)
  };
};

export const matchResumeWithJob = async (resumeText, job, profile = {}) => {
  const prompt = `You are an expert technical recruiter and career matching engine. Compare the resume to the job description and return ONLY valid JSON.

Use this exact schema:
{
  "summary": "overall match explanation",
  "compatibilityScore": 0-100,
  "matchedSkills": [],
  "missingSkills": [],
  "strengths": [],
  "weaknesses": [],
  "whySuitable": [],
  "recommendations": [{"priority":"high|medium|low","area":"","issue":"","suggestion":"","example":""}],
  "improvementTips": []
}

compatibilityScore is YOUR estimated match score from 0 to 100 based on explicit evidence in the resume and job description. Do not invent experience. Penalize missing required skills and vague descriptions.

${resumeContext(resumeText, profile)}

${jobContext(job)}`;

  const result = requireObject(await callGemini(prompt, { temperature: 0.2 }), 'job match result');
  return {
    ...result,
    compatibilityScore: clampScore(result.compatibilityScore ?? result.matchScore),
    summary: asString(result.summary),
    strengths: asStringArray(result.strengths),
    weaknesses: asStringArray(result.weaknesses),
    missingSkills: asStringArray(result.missingSkills),
    matchedSkills: asStringArray(result.matchedSkills),
    recommendations: normalizeRecommendations(result.recommendations),
    whySuitable: asStringArray(result.whySuitable),
    improvementTips: asStringArray(result.improvementTips)
  };
};

export const improveResume = async ({ resumeText, targetRole, jobDescription, section = 'all', profile = {} }) => {
  const sectionInstruction = {
    summary: 'Return only the professional summary section.',
    experience: 'Return only improved experience bullet points, preserving every fact.',
    projects: 'Return only improved project descriptions, preserving every fact.',
    skills: 'Return only a reorganized skills section and keyword suggestions grounded in the resume.',
    all: 'Return improved summary, experience, projects, and skills sections.'
  }[section] || 'Return improved resume content.';

  const prompt = `You are an expert resume writer. Rewrite the resume content to be more professional, concise, and ATS-friendly.

Rules:
- NEVER invent jobs, employers, dates, degrees, certifications, projects, metrics, technologies, or responsibilities.
- You may rephrase, reorder, quantify only metrics explicitly present, and suggest clearly labeled optional additions for the user to fill in.
- Use strong action verbs and concise bullets.
- ${sectionInstruction}

Return ONLY valid JSON:
{
  "summary": "",
  "experience": [{"title":"", "company":"", "bullets":[] }],
  "projects": [{"name":"", "description":"", "bullets":[]}],
  "skills": [],
  "notes": [{"area":"", "suggestion":""}],
  "disclaimer": "This is AI-generated drafting assistance. Review carefully and do not add claims that are not true."
}

TARGET ROLE: ${targetRole || profile.targetRole || 'Not provided'}
${jobDescription ? `\nJOB DESCRIPTION:\n${String(jobDescription).slice(0, 20000)}\n` : ''}
${resumeContext(resumeText, profile)}`;

  const result = requireObject(await callGemini(prompt, { temperature: 0.5, maxOutputTokens: 6144 }), 'improved resume');
  return {
    ...result,
    summary: asString(result.summary),
    experience: normalizeExperience(result.experience),
    projects: normalizeProjects(result.projects),
    skills: asStringArray(result.skills, 100),
    notes: normalizeNotes(result.notes),
    disclaimer: asString(result.disclaimer, 'Review all AI-generated content carefully before using it.')
  };
};

export const analyzeSkillGap = async (resumeText, job, profile = {}) => {
  const prompt = `You are a career development coach and skills analyst. Compare the candidate's resume to the job requirements and return ONLY valid JSON.

Use this exact schema:
{
  "summary": "skill gap overview",
  "compatibilityScore": 0-100,
  "matchedSkills": [],
  "missingSkills": [],
  "skillGaps": [{"skill":"", "importance":"required|preferred|nice_to_have", "reason":"", "learningResources":[], "projectIdeas":[]}],
  "roadmap": [{"phase":"", "title":"", "duration":"", "topics":[], "projects":[], "resources":[]}],
  "recommendations": []
}

Provide a practical, personalized roadmap. Do not invent skills already possessed; use only the resume and job description as evidence.

${resumeContext(resumeText, profile)}

${jobContext(job)}`;

  const result = requireObject(await callGemini(prompt, { temperature: 0.35, maxOutputTokens: 6144 }), 'skill gap result');
  return {
    ...result,
    compatibilityScore: clampScore(result.compatibilityScore ?? result.matchScore),
    summary: asString(result.summary),
    matchedSkills: asStringArray(result.matchedSkills),
    missingSkills: asStringArray(result.missingSkills),
    skillGaps: normalizeSkillGaps(result.skillGaps),
    roadmap: normalizeRoadmap(result.roadmap),
    recommendations: asStringArray(result.recommendations)
  };
};

export const generateInterviewQuestions = async ({ resumeText, job, type = 'mixed', count = 8, profile = {} }) => {
  const safeCount = Math.min(Math.max(Number(count) || 8, 3), 15);
  const prompt = `You are an expert interviewer preparing a realistic practice session. Generate interview questions based ONLY on the resume and job description.

Return ONLY valid JSON as an array with exactly ${safeCount} objects:
[{
  "type": "technical|hr",
  "category": "e.g. React, System Design, Behavioral",
  "difficulty": "easy|medium|hard",
  "question": "",
  "expectedPoints": [],
  "evaluationCriteria": ""
}]

Requested interview type: ${type}. Mix technical and HR questions for mixed mode. Questions must be answerable from the provided context. Do not ask about technologies absent from both sources unless clearly hypothetical.

RESUME PROFILE:
${JSON.stringify(profile)}

${resumeContext(resumeText, profile)}

${jobContext(job)}`;

  const result = await callGemini(prompt, { temperature: 0.6, maxOutputTokens: 6144 });
  const questions = Array.isArray(result) ? result : result?.questions;
  if (!Array.isArray(questions)) throw new ApiError(502, 'AI response did not include interview questions');

  return questions.slice(0, safeCount).map((question, index) => ({
    id: `q_${Date.now()}_${index}`,
    type: question.type === 'hr' ? 'hr' : 'technical',
    category: asString(question.category, 'General'),
    difficulty: ['easy', 'medium', 'hard'].includes(question.difficulty) ? question.difficulty : 'medium',
    question: asString(question.question),
    expectedPoints: asStringArray(question.expectedPoints, 10),
    evaluationCriteria: asString(question.evaluationCriteria),
    answer: '',
    evaluation: null
  })).filter((question) => question.question);
};

export const evaluateInterviewAnswer = async ({ question, answer, resumeText = '', job = null, profile = {} }) => {
  if (!answer || !answer.trim()) throw new ApiError(400, 'Answer is required');

  const prompt = `You are a fair but rigorous interview evaluator. Evaluate the candidate's answer and return ONLY valid JSON.

Schema:
{
  "score": 0-100,
  "feedback": "specific feedback",
  "strengths": [],
  "improvements": [],
  "sampleAnswerOutline": []
}

Evaluate correctness, completeness, communication, relevance, and evidence from the resume/job context. Do not reward invented claims.

QUESTION: ${question.question}
EXPECTED POINTS: ${JSON.stringify(question.expectedPoints || [])}
CANDIDATE ANSWER: ${answer}

${job ? jobContext(job) : ''}
${resumeText ? `RESUME EXCERPT:\n${resumeText.slice(0, 12000)}` : ''}
${profile ? `PROFILE:\n${JSON.stringify(profile)}` : ''}`;

  const result = requireObject(await callGemini(prompt, { temperature: 0.2 }), 'answer evaluation');
  return {
    ...result,
    score: clampScore(result.score ?? result.overallScore),
    feedback: asString(result.feedback),
    strengths: asStringArray(result.strengths),
    improvements: asStringArray(result.improvements || result.areasForImprovement),
    sampleAnswerOutline: asStringArray(result.sampleAnswerOutline || result.modelAnswerPoints)
  };
};

export const careerChat = async ({ message, history = [], profile = {} }) => {
  const transcript = history
    .slice(-12)
    .map((item) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content}`)
    .join('\n');

  const prompt = `You are AI Career Copilot, a concise, practical career assistant for students and job seekers. Answer questions about resumes, ATS optimization, job search, skill gaps, placements, technical interviews, HR interviews, and career planning.

Rules:
- Be accurate, encouraging, and specific.
- Do not invent the user's experience or qualifications.
- Ask a brief clarifying question when needed.
- Keep responses under 250 words unless the user asks for detail.
- You can provide general guidance, but do not claim access to live job listings or private employer data.

USER PROFILE:\n${JSON.stringify(profile)}

CONVERSATION HISTORY:\n${transcript || 'No prior messages.'}

USER MESSAGE:\n${message}`;

  return callGemini(prompt, { json: false, temperature: 0.5, maxOutputTokens: 1200 });
};

export const generateEmbedding = async (text) => {
  const apiKey = requireApiKey();
  const model = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
  const response = await fetch(`${GEMINI_BASE_URL}/${model}:embedContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ model: `models/${model}`, content: { parts: [{ text: String(text).slice(0, 8000) }] } })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(502, data?.error?.message || 'Gemini embedding request failed');
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || !values.length) throw new ApiError(502, 'Gemini returned no embedding');
  return values;
};

export const cosineSimilarity = (a = [], b = []) => {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
};
