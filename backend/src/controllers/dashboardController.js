import Resume from '../models/Resume.js';
import JobDescription from '../models/JobDescription.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import InterviewSession from '../models/InterviewSession.js';

export const getDashboard = async (req, res) => {
  const userId = req.user._id;
  const [resumeCount, jobCount, resumeAnalysisCount, jobMatchCount, sessionCount, analyses, interviews] = await Promise.all([
    Resume.countDocuments({ user: userId }),
    JobDescription.countDocuments({ user: userId }),
    ResumeAnalysis.countDocuments({ user: userId, analysisType: 'resume_analysis' }),
    ResumeAnalysis.countDocuments({ user: userId, analysisType: 'job_match' }),
    InterviewSession.countDocuments({ user: userId }),
    ResumeAnalysis.find({ user: userId }).sort({ createdAt: -1 }).limit(100),
    InterviewSession.find({ user: userId }).sort({ createdAt: -1 }).limit(20)
  ]);

  const scoredAnalyses = analyses.filter((analysis) => Number.isFinite(analysis.compatibilityScore));
  const averageScore = scoredAnalyses.length
    ? Math.round(scoredAnalyses.reduce((sum, analysis) => sum + analysis.compatibilityScore, 0) / scoredAnalyses.length)
    : null;

  const countByType = analyses.reduce((acc, analysis) => {
    acc[analysis.analysisType] = (acc[analysis.analysisType] || 0) + 1;
    return acc;
  }, {});

  const frequency = (field) => {
    const counts = {};
    analyses.forEach((analysis) => {
      (analysis[field] || []).forEach((skill) => {
        const key = String(skill).trim().toLowerCase();
        if (key) counts[key] = (counts[key] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([skill, count]) => ({ skill, count }));
  };

  const scoreTrend = [...analyses]
    .filter((analysis) => Number.isFinite(analysis.compatibilityScore))
    .slice(0, 15)
    .reverse()
    .map((analysis) => ({
      date: analysis.createdAt.toISOString().slice(0, 10),
      score: analysis.compatibilityScore,
      type: analysis.analysisType
    }));

  const interviewProgress = {
    total: sessionCount,
    completed: interviews.filter((session) => session.status === 'completed').length,
    inProgress: interviews.filter((session) => session.status === 'in_progress').length,
    averageScore: interviews.filter((session) => Number.isFinite(session.overallScore)).length
      ? Math.round(
          interviews
            .filter((session) => Number.isFinite(session.overallScore))
            .reduce((sum, session) => sum + session.overallScore, 0) /
            interviews.filter((session) => Number.isFinite(session.overallScore)).length
        )
      : null
  };

  res.json({
    stats: {
      resumesAnalyzed: resumeAnalysisCount,
      resumesUploaded: resumeCount,
      averageCompatibilityScore: averageScore,
      jobDescriptionsAnalyzed: jobMatchCount,
      jobDescriptionsSaved: jobCount,
      analysesByType: countByType,
      interviewSessions: sessionCount
    },
    mostMatchedSkills: frequency('matchedSkills'),
    missingSkills: frequency('missingSkills'),
    scoreTrend,
    recentAnalyses: analyses.slice(0, 8).map((analysis) => ({
      id: analysis._id,
      type: analysis.analysisType,
      score: analysis.compatibilityScore,
      summary: analysis.summary,
      resume: analysis.resume,
      job: analysis.job,
      createdAt: analysis.createdAt
    })),
    recentInterviews: interviews.slice(0, 5).map((session) => ({
      id: session._id,
      title: session.title,
      type: session.type,
      status: session.status,
      overallScore: session.overallScore,
      createdAt: session.createdAt
    })),
    interviewProgress
  });
};
