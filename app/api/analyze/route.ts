import { type NextRequest, NextResponse } from "next/server";
import { groq } from "@ai-sdk/groq";
import { generateObject } from "ai";
import { z } from "zod";

const AnalysisSchema = z.object({
  overallScore: z.number().min(0).max(100),
  keywordScore: z.number().min(0).max(100),
  structureScore: z.number().min(0).max(100),
  formatScore: z.number().min(0).max(100),
  achievementScore: z.number().min(0).max(100),
  matchedKeywords: z.array(z.string()).max(15),
  missingKeywords: z.array(z.string()).max(10),
  recommendations: z.array(z.string()).max(8),
  detailedFeedback: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const { resumeText, jobDescription } = await request.json();

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        { error: "Resume text and job description are required" },
        { status: 400 }
      );
    }

    const useGroqAI = process.env.GROQ_API_KEY;

    let analysis;

    if (useGroqAI) {
      analysis = await analyzeWithGroqAI(resumeText, jobDescription);
    } else {
      analysis = await analyzeWithAdvancedMock(resumeText, jobDescription);
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Analysis error:", error);
    return NextResponse.json(
      { error: "Failed to analyze resume" },
      { status: 500 }
    );
  }
}

async function analyzeWithGroqAI(resumeText: string, jobDescription: string) {
  const prompt = `You are an expert ATS (Applicant Tracking System) analyzer and career consultant. Analyze the following resume against the job description and provide a comprehensive ATS compatibility assessment.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Please analyze the resume's ATS compatibility across these dimensions:

1. KEYWORD MATCHING (0-100): How well does the resume match the job's required keywords, skills, and technologies?
2. RESUME STRUCTURE (0-100): Does the resume have proper ATS-friendly formatting, clear sections, and logical organization?
3. FORMAT QUALITY (0-100): Is the resume well-formatted with appropriate length, bullet points, dates, and professional presentation?
4. ACHIEVEMENT IMPACT (0-100): Does the resume include quantified achievements, action verbs, and measurable results?

For each dimension, consider:
- Technical skills alignment
- Industry-specific terminology
- Experience level match
- Education requirements
- Soft skills mentioned
- Professional formatting standards

Provide specific matched keywords (up to 15) that appear in both documents.
Identify critical missing keywords (up to 10) that are important in the job description but absent from the resume.
Generate actionable recommendations (up to 8) for improving ATS compatibility.
Include detailed feedback explaining the analysis.

Calculate an overall ATS score (0-100) as a weighted average: keyword matching (40%), structure (25%), format (20%), achievements (15%).`;

  try {
    const result = await generateObject({
      model: groq("moonshotai/kimi-k2-instruct"),
      prompt,
      schema: AnalysisSchema,
      temperature: 0.3,
    });

    return {
      ...result.object,
      analysisDate: new Date().toISOString(),
    };
  } catch (error) {
    // Fallback to mock analysis if AI fails
    return analyzeWithAdvancedMock(resumeText, jobDescription);
  }
}

async function analyzeWithAdvancedMock(
  resumeText: string,
  jobDescription: string
) {
  // Simulate AI processing time
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const jobKeywords = extractAdvancedKeywords(jobDescription);
  const resumeKeywords = extractAdvancedKeywords(resumeText);

  // Calculate multiple scoring dimensions
  const keywordScore = calculateAdvancedKeywordMatch(
    jobKeywords,
    resumeKeywords,
    jobDescription,
    resumeText
  );
  const structureScore = analyzeAdvancedResumeStructure(resumeText);
  const formatScore = analyzeResumeFormat(resumeText);
  const achievementScore = analyzeAchievements(resumeText);

  // Calculate weighted overall ATS score
  const overallScore = Math.round(
    keywordScore * 0.4 +
      structureScore * 0.25 +
      formatScore * 0.2 +
      achievementScore * 0.15
  );

  // Generate comprehensive recommendations
  const recommendations = generateAdvancedRecommendations(
    jobKeywords,
    resumeKeywords,
    resumeText,
    jobDescription,
    keywordScore,
    structureScore,
    formatScore,
    achievementScore
  );

  return {
    overallScore,
    keywordScore: Math.round(keywordScore),
    structureScore: Math.round(structureScore),
    formatScore: Math.round(formatScore),
    achievementScore: Math.round(achievementScore),
    matchedKeywords: findMatchedKeywords(jobKeywords, resumeKeywords),
    missingKeywords: findMissingCriticalKeywords(
      jobKeywords,
      resumeKeywords,
      jobDescription
    ).slice(0, 8),
    recommendations,
    detailedFeedback: generateDetailedFeedback(
      overallScore,
      keywordScore,
      structureScore,
      formatScore,
      achievementScore
    ),
    analysisDate: new Date().toISOString(),
  };
}

function generateDetailedFeedback(
  overallScore: number,
  keywordScore: number,
  structureScore: number,
  formatScore: number,
  achievementScore: number
): string {
  let feedback = `Your resume received an overall ATS compatibility score of ${overallScore}/100. `;

  if (overallScore >= 80) {
    feedback += "Excellent! Your resume is well-optimized for ATS systems. ";
  } else if (overallScore >= 60) {
    feedback += "Good foundation with room for improvement. ";
  } else {
    feedback +=
      "Significant improvements needed for better ATS compatibility. ";
  }

  feedback += `Keyword matching scored ${keywordScore}/100, indicating ${
    keywordScore >= 70 ? "strong" : keywordScore >= 50 ? "moderate" : "weak"
  } alignment with job requirements. `;

  feedback += `Resume structure scored ${structureScore}/100, showing ${
    structureScore >= 70 ? "well-organized" : "needs better organization"
  } formatting. `;

  feedback += `Achievement impact scored ${achievementScore}/100, ${
    achievementScore >= 60
      ? "demonstrating good quantified results"
      : "requiring more measurable accomplishments"
  }.`;

  return feedback;
}

function extractAdvancedKeywords(text: string): string[] {
  const stopWords = new Set([
    "the",
    "a",
    "an",
    "and",
    "or",
    "but",
    "in",
    "on",
    "at",
    "to",
    "for",
    "of",
    "with",
    "by",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "being",
    "have",
    "has",
    "had",
    "do",
    "does",
    "did",
    "will",
    "would",
    "could",
    "should",
    "may",
    "might",
    "must",
    "can",
    "this",
    "that",
    "these",
    "those",
    "we",
    "you",
    "they",
    "them",
    "their",
    "our",
    "your",
    "my",
    "me",
    "i",
    "he",
    "she",
    "it",
    "him",
    "her",
  ]);

  // Extract multi-word technical terms and skills
  const multiWordPatterns = [
    /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g, // Proper nouns (technologies, companies)
    /\b\w+(?:\.\w+)+\b/g, // Technical terms with dots (React.js, Node.js)
    /\b\w+(?:-\w+)+\b/g, // Hyphenated terms (full-stack, cross-platform)
    /\b(?:Bachelor|Master|PhD|MBA|BS|MS|BA|MA)(?:\s+(?:of|in|degree))?\s+\w+(?:\s+\w+)*\b/gi, // Degrees
  ];

  const keywords: string[] = [];

  // Extract multi-word patterns
  multiWordPatterns.forEach((pattern) => {
    const matches = text.match(pattern) || [];
    keywords.push(...matches.map((match) => match.trim().toLowerCase()));
  });

  // Extract single words
  const singleWords = text
    .toLowerCase()
    .replace(/[^\w\s.-]/g, " ")
    .split(/\s+/)
    .filter(
      (word) => word.length > 2 && !stopWords.has(word) && !/^\d+$/.test(word) // Exclude pure numbers
    );

  keywords.push(...singleWords);

  // Remove duplicates and prioritize longer, more specific terms
  return [...new Set(keywords)]
    .sort((a, b) => b.length - a.length)
    .slice(0, 100);
}

function calculateAdvancedKeywordMatch(
  jobKeywords: string[],
  resumeKeywords: string[],
  jobDescription: string,
  resumeText: string
): number {
  if (jobKeywords.length === 0) return 0;

  // Weight keywords by importance (longer terms and technical skills get higher weight)
  const weightedMatches = jobKeywords.map((jobKeyword) => {
    const weight = Math.min(jobKeyword.length / 5, 3); // Longer terms get more weight
    const isMatch = resumeKeywords.some(
      (resumeKeyword) =>
        resumeKeyword.includes(jobKeyword) ||
        jobKeyword.includes(resumeKeyword) ||
        areSimilarTerms(jobKeyword, resumeKeyword)
    );
    return isMatch ? weight : 0;
  });

  const totalWeight = jobKeywords.reduce(
    (sum, keyword) => sum + Math.min(keyword.length / 5, 3),
    0
  );
  const matchedWeight = weightedMatches.reduce(
    (sum, weight) => sum + weight,
    0
  );

  return totalWeight > 0 ? (matchedWeight / totalWeight) * 100 : 0;
}

function areSimilarTerms(term1: string, term2: string): boolean {
  const synonyms: { [key: string]: string[] } = {
    javascript: ["js", "ecmascript"],
    python: ["py"],
    management: ["managing", "managed", "manager", "lead", "leading"],
    development: ["dev", "developing", "developer", "build", "building"],
    analysis: ["analyze", "analytical", "analyst"],
    design: ["designing", "designer", "designed"],
    marketing: ["market", "promotion", "advertising"],
    sales: ["selling", "revenue", "business development"],
  };

  for (const [key, values] of Object.entries(synonyms)) {
    if (
      (key === term1 && values.includes(term2)) ||
      (key === term2 && values.includes(term1))
    ) {
      return true;
    }
  }
  return false;
}

function analyzeAdvancedResumeStructure(resumeText: string): number {
  let score = 0;
  const text = resumeText.toLowerCase();

  const essentialSections = [
    {
      name: "contact",
      keywords: ["email", "phone", "@", "linkedin", "github", "portfolio"],
      weight: 15,
      required: true,
    },
    {
      name: "experience",
      keywords: [
        "experience",
        "work",
        "employment",
        "position",
        "job",
        "role",
        "career",
      ],
      weight: 30,
      required: true,
    },
    {
      name: "education",
      keywords: [
        "education",
        "degree",
        "university",
        "college",
        "school",
        "certification",
      ],
      weight: 20,
      required: true,
    },
    {
      name: "skills",
      keywords: [
        "skills",
        "technologies",
        "proficient",
        "expertise",
        "competencies",
      ],
      weight: 20,
      required: false,
    },
    {
      name: "achievements",
      keywords: [
        "achieved",
        "accomplished",
        "improved",
        "increased",
        "reduced",
        "optimized",
      ],
      weight: 15,
      required: false,
    },
  ];

  essentialSections.forEach((section) => {
    const hasSection = section.keywords.some((keyword) =>
      text.includes(keyword)
    );
    if (hasSection) {
      score += section.weight;
    } else if (section.required) {
      score -= 10; // Penalty for missing required sections
    }
  });

  return Math.max(0, Math.min(score, 100));
}

function analyzeResumeFormat(resumeText: string): number {
  let score = 0;

  // Length analysis
  const length = resumeText.length;
  if (length >= 800 && length <= 4000) score += 25;
  else if (length >= 500) score += 15;

  // Structure indicators
  const lines = resumeText.split("\n").length;
  if (lines > 15) score += 20; // Good structure with line breaks

  // Bullet points or structured lists
  const bulletPoints = (resumeText.match(/[•\-*]/g) || []).length;
  if (bulletPoints > 5) score += 20;

  // Professional formatting indicators
  if (resumeText.match(/\b\d{4}\b/g)) score += 10; // Years mentioned
  if (
    resumeText.match(
      /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi
    )
  )
    score += 10; // Dates
  if (resumeText.match(/\b\d+%\b/g)) score += 15; // Percentages (quantified achievements)

  return Math.min(score, 100);
}

function analyzeAchievements(resumeText: string): number {
  let score = 0;
  const text = resumeText.toLowerCase();

  // Quantified achievements
  const quantifiers = [
    /\b\d+%\b/g, // Percentages
    /\b\$\d+(?:,\d{3})*(?:\.\d{2})?\b/g, // Money amounts
    /\b\d+(?:,\d{3})*\+?\s*(?:users|customers|clients|people|employees)\b/g, // User counts
    /\b(?:increased|improved|reduced|saved|generated|grew)\s+(?:by\s+)?\d+/gi, // Action + number
  ];

  quantifiers.forEach((pattern) => {
    const matches = resumeText.match(pattern) || [];
    score += matches.length * 15;
  });

  // Action verbs indicating achievements
  const actionVerbs = [
    "achieved",
    "accomplished",
    "improved",
    "increased",
    "reduced",
    "optimized",
    "streamlined",
    "implemented",
    "developed",
    "created",
    "built",
    "designed",
    "launched",
    "delivered",
    "managed",
    "led",
    "supervised",
    "coordinated",
    "organized",
    "established",
  ];

  actionVerbs.forEach((verb) => {
    if (text.includes(verb)) score += 5;
  });

  return Math.min(score, 100);
}

function generateAdvancedRecommendations(
  jobKeywords: string[],
  resumeKeywords: string[],
  resumeText: string,
  jobDescription: string,
  keywordScore: number,
  structureScore: number,
  formatScore: number,
  achievementScore: number
): string[] {
  const recommendations: string[] = [];

  // Keyword-based recommendations
  if (keywordScore < 50) {
    recommendations.push(
      "Incorporate more relevant keywords from the job description throughout your resume"
    );
    const missingCritical = findMissingCriticalKeywords(
      jobKeywords,
      resumeKeywords,
      jobDescription
    ).slice(0, 3);
    if (missingCritical.length > 0) {
      recommendations.push(
        `Add these important keywords: ${missingCritical.join(", ")}`
      );
    }
  }

  // Structure recommendations
  if (structureScore < 70) {
    recommendations.push(
      "Organize your resume with clear sections: Contact, Experience, Education, Skills"
    );
    recommendations.push(
      "Use consistent formatting and bullet points for better readability"
    );
  }

  // Format recommendations
  if (formatScore < 60) {
    recommendations.push(
      "Add quantified achievements with specific numbers, percentages, or dollar amounts"
    );
    recommendations.push(
      "Include dates and duration for all positions and education"
    );
  }

  // Achievement recommendations
  if (achievementScore < 50) {
    recommendations.push(
      "Use strong action verbs to describe your accomplishments (achieved, improved, led)"
    );
    recommendations.push(
      "Quantify your impact with metrics wherever possible (increased sales by 25%)"
    );
  }

  // Length recommendations
  if (resumeText.length < 800) {
    recommendations.push(
      "Expand your resume with more detailed descriptions of your experience and achievements"
    );
  } else if (resumeText.length > 4000) {
    recommendations.push(
      "Consider condensing your resume to 1-2 pages for optimal ATS scanning"
    );
  }

  return recommendations.slice(0, 8);
}

function findMatchedKeywords(
  jobKeywords: string[],
  resumeKeywords: string[]
): string[] {
  return jobKeywords.filter((jobKeyword) =>
    resumeKeywords.some(
      (resumeKeyword) =>
        resumeKeyword.includes(jobKeyword) ||
        jobKeyword.includes(resumeKeyword) ||
        areSimilarTerms(jobKeyword, resumeKeyword)
    )
  );
}

function findMissingCriticalKeywords(
  jobKeywords: string[],
  resumeKeywords: string[],
  jobDescription: string
): string[] {
  // Prioritize keywords that appear multiple times in job description
  const keywordFrequency: { [key: string]: number } = {};

  jobKeywords.forEach((keyword) => {
    const regex = new RegExp(keyword, "gi");
    const matches = jobDescription.match(regex) || [];
    keywordFrequency[keyword] = matches.length;
  });

  return jobKeywords
    .filter(
      (jobKeyword) =>
        !resumeKeywords.some(
          (resumeKeyword) =>
            resumeKeyword.includes(jobKeyword) ||
            jobKeyword.includes(resumeKeyword) ||
            areSimilarTerms(jobKeyword, resumeKeyword)
        )
    )
    .sort((a, b) => (keywordFrequency[b] || 0) - (keywordFrequency[a] || 0));
}
