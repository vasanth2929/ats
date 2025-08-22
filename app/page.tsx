"use client";

import type React from "react";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Upload,
  FileText,
  CheckCircle,
  Briefcase,
  Lightbulb,
  Loader2,
  Edit3,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AnalysisResult {
  overallScore: number;
  keywordScore: number;
  structureScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
  analysisDate: string;
}

export default function ATSScorePage() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null
  );
  const [showResultsModal, setShowResultsModal] = useState(false);
  const { toast } = useToast();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      const files = Array.from(e.dataTransfer.files);
      const file = files[0];

      if (
        file &&
        (file.type === "application/pdf" ||
          file.type === "application/msword" ||
          file.type ===
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
      ) {
        handleFileUpload(file);
      } else {
        toast({
          title: "Invalid file type",
          description: "Please upload a PDF or Word document.",
          variant: "destructive",
        });
      }
    },
    [toast]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFileUpload(file);
      }
    },
    []
  );

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setIsParsingResume(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.requiresManualInput) {
          setUploadedFile(file);
          setResumeText(""); // Clear any partial content
          toast({
            title: "Manual input required",
            description:
              result.error +
              " Please use the Resume Content section below to paste your text.",
            variant: "destructive",
          });
          return;
        }
        throw new Error(result.error || "Failed to parse file");
      }

      setResumeText(result.text);
      setUploadedFile(file);

      toast({
        title: "Resume uploaded and parsed successfully",
        description: `${file.name} has been processed. You can now edit the content if needed.`,
      });
    } catch (error) {
      console.error("Resume parsing error:", error);
      toast({
        title: "File parsing failed",
        description:
          error instanceof Error
            ? error.message
            : "Please try a different file or paste your resume content manually.",
        variant: "destructive",
      });
      setUploadedFile(file);
      setResumeText(""); // Clear any partial content
    } finally {
      setIsUploading(false);
      setIsParsingResume(false);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    setResumeText("");
    toast({
      title: "Resume removed",
      description: "You can upload a new resume file.",
    });
  };

  const handleJobDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setJobDescription(e.target.value);
  };

  const clearJobDescription = () => {
    setJobDescription("");
    toast({
      title: "Job description cleared",
      description: "You can paste a new job description.",
    });
  };

  const handleAnalyze = async () => {
    if (!resumeText.trim() || !jobDescription.trim()) {
      toast({
        title: "Missing information",
        description: "Please upload a resume and provide a job description.",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeText: resumeText.trim(),
          jobDescription,
        }),
      });

      if (!response.ok) {
        throw new Error("Analysis failed");
      }

      const data = await response.json();
      setAnalysisResult(data.analysis);
      setShowResultsModal(true);

      toast({
        title: "Analysis complete!",
        description: `Your resume scored ${data.analysis.overallScore}/100 for ATS compatibility.`,
      });
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis failed",
        description:
          "There was an error analyzing your resume. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startNewAnalysis = () => {
    setShowResultsModal(false);
    setAnalysisResult(null);
    setUploadedFile(null);
    setResumeText("");
    setJobDescription("");
  };

  const closeModal = () => {
    setShowResultsModal(false);
  };

  const triggerFileInput = () => {
    const fileInput = document.getElementById(
      "resume-upload"
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {showResultsModal && analysisResult && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-background border-b border-border p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-foreground">
                ATS Analysis Results
              </h2>
              <Button variant="ghost" size="sm" onClick={closeModal}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">
                    ATS Compatibility Score
                  </CardTitle>
                  <div className="flex items-center justify-center mt-4">
                    <div className="relative w-32 h-32">
                      <svg
                        className="w-32 h-32 transform -rotate-90"
                        viewBox="0 0 120 120"
                      >
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="none"
                          className="text-muted"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="none"
                          strokeDasharray={`${
                            (analysisResult.overallScore / 100) * 314
                          } 314`}
                          className="text-primary"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-bold text-foreground">
                          {analysisResult.overallScore}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-muted-foreground mt-2">
                    {analysisResult.overallScore >= 80
                      ? "Excellent compatibility!"
                      : analysisResult.overallScore >= 60
                      ? "Good compatibility with room for improvement"
                      : "Needs improvement for better ATS compatibility"}
                  </p>
                </CardHeader>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Keyword Match</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-500"
                          style={{ width: `${analysisResult.keywordScore}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">
                        {analysisResult.keywordScore}%
                      </span>
                    </div>
                  </CardHeader>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Resume Structure</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-500"
                          style={{ width: `${analysisResult.structureScore}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">
                        {analysisResult.structureScore}%
                      </span>
                    </div>
                  </CardHeader>
                </Card>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-green-600">
                      Matched Keywords
                    </CardTitle>
                    <CardDescription>
                      Keywords found in your resume
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.matchedKeywords
                        .slice(0, 10)
                        .map((keyword, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-green-100 text-green-800 rounded-md text-sm"
                          >
                            {keyword}
                          </span>
                        ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-orange-600">
                      Missing Keywords
                    </CardTitle>
                    <CardDescription>
                      Important keywords to consider adding
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.missingKeywords
                        .slice(0, 10)
                        .map((keyword, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-orange-100 text-orange-800 rounded-md text-sm"
                          >
                            {keyword}
                          </span>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5" />
                    Recommendations
                  </CardTitle>
                  <CardDescription>
                    Actionable tips to improve your ATS score
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {analysisResult.recommendations.map(
                      (recommendation, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                          <span className="text-foreground">
                            {recommendation}
                          </span>
                        </li>
                      )
                    )}
                  </ul>
                </CardContent>
              </Card>

              <div className="flex gap-4 justify-center pt-4 border-t border-border">
                <Button variant="outline" onClick={startNewAnalysis}>
                  Analyze Another Resume
                </Button>
                {/* <Button onClick={() => window.print()}>Save Results</Button> */}
                <Button variant="secondary" onClick={closeModal}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">ATS Score</h1>
              <p className="text-sm text-muted-foreground">
                Resume Compatibility Checker
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Check Your Resume's ATS Compatibility
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Upload your resume and paste a job description to get an instant
              compatibility score and recommendations to improve your chances of
              passing ATS filters.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload Your Resume
                </CardTitle>
                <CardDescription>
                  Supported formats: PDF, DOC, DOCX (Max size: 10MB)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!uploadedFile ? (
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      isDragOver
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                        <Upload className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-lg font-medium text-foreground mb-2">
                          {isDragOver
                            ? "Drop your resume here"
                            : "Drag and drop your resume"}
                        </p>
                        <p className="text-sm text-muted-foreground mb-4">
                          or click to browse files
                        </p>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleFileSelect}
                          className="hidden"
                          id="resume-upload"
                          disabled={isUploading}
                        />
                        <Button
                          variant="outline"
                          className="cursor-pointer bg-transparent"
                          disabled={isUploading}
                          onClick={triggerFileInput}
                          type="button"
                        >
                          {isUploading ? "Uploading..." : "Choose File"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-primary" />
                      <div>
                        <p className="font-medium text-foreground">
                          {uploadedFile.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                          {isParsingResume && " • Parsing content..."}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={removeFile}>
                      Remove
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5" />
                  Job Description
                </CardTitle>
                <CardDescription>
                  Paste the complete job posting to analyze compatibility (
                  {jobDescription.length}/10000 characters)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Paste the job description here including requirements, responsibilities, and qualifications..."
                  value={jobDescription}
                  onChange={handleJobDescriptionChange}
                  className="min-h-[200px] resize-none border-2 border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
                  maxLength={10000}
                />

                {jobDescription.length > 0 && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      Job description added ({jobDescription.length} characters)
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearJobDescription}
                    >
                      Clear
                    </Button>
                  </div>
                )}

                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-foreground mb-2">
                        Tips for better analysis:
                      </h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>
                          • Include the complete job posting with requirements
                          and qualifications
                        </li>
                        <li>
                          • Copy skills, technologies, and experience
                          requirements
                        </li>
                        <li>
                          • Include company information and role
                          responsibilities
                        </li>
                        <li>
                          • Avoid truncated or incomplete job descriptions
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {uploadedFile && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Edit3 className="w-5 h-5" />
                  Resume Content
                </CardTitle>
                <CardDescription>
                  {resumeText.length > 0
                    ? `Review and edit your parsed resume content (${resumeText.length} characters)`
                    : "Paste your resume content here manually (required for PDF files)"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isParsingResume ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    <span>Parsing resume content...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Textarea
                      placeholder={
                        resumeText.length > 0
                          ? "Your resume content will appear here after parsing. You can edit it if needed..."
                          : "Please paste your complete resume content here. Include all sections: contact info, summary, experience, education, skills, etc."
                      }
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      className="min-h-[300px] resize-none border-2 border-border focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono text-sm"
                    />

                    <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <Lightbulb className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-medium text-foreground mb-2">
                            {resumeText.length > 0
                              ? "Editing Tips:"
                              : "Manual Input Tips:"}
                          </h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {resumeText.length > 0 ? (
                              <>
                                <li>
                                  • Review the parsed content for accuracy
                                </li>
                                <li>
                                  • Add missing information or correct any
                                  parsing errors
                                </li>
                                <li>
                                  • Ensure all your key skills and experiences
                                  are included
                                </li>
                                <li>
                                  • The edited content will be used for ATS
                                  analysis
                                </li>
                              </>
                            ) : (
                              <>
                                <li>
                                  • Copy and paste your complete resume text
                                </li>
                                <li>
                                  • Include all sections: contact, summary,
                                  experience, education, skills
                                </li>
                                <li>
                                  • Maintain original formatting and structure
                                  where possible
                                </li>
                                <li>
                                  • This content will be analyzed against the
                                  job description
                                </li>
                              </>
                            )}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {resumeText.trim() && jobDescription.trim().length > 100 && (
            <div className="my-8 text-center">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center gap-3 mb-4">
                    <CheckCircle className="w-6 h-6 text-primary" />
                    <p className="text-lg font-medium text-foreground">
                      Ready for Analysis!
                    </p>
                  </div>
                  <p className="text-muted-foreground mb-6">
                    Your resume content and job description are ready. Click
                    below to get your ATS compatibility score.
                  </p>
                  <Button
                    size="lg"
                    className="bg-primary hover:bg-primary/90"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing Resume...
                      </>
                    ) : (
                      "Analyze Resume Compatibility"
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* {(uploadedFile || jobDescription.trim().length > 0) && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Progress</span>
                <span className="text-sm text-muted-foreground">
                  {resumeText.trim() && jobDescription.trim().length > 100
                    ? "2"
                    : resumeText.trim() || jobDescription.trim().length > 0
                      ? "1"
                      : "0"}
                  /2 completed
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      resumeText.trim() && jobDescription.trim().length > 100
                        ? 100
                        : resumeText.trim() || jobDescription.trim().length > 0
                          ? 50
                          : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )} */}
        </div>
      </main>
    </div>
  );
}
