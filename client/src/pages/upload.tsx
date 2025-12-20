import { useState, useRef, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useCreateAnalysis } from "@/hooks/use-analyses";
import { analyzeFrame } from "@/lib/detection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ResultBadge } from "@/components/result-badge";
import { UploadCloud, Video, AlertCircle, Loader2, Play } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

type AnalysisState = "idle" | "analyzing" | "complete" | "error";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [status, setStatus] = useState<AnalysisState>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ isDeepfake: boolean; confidence: number } | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const createAnalysis = useCreateAnalysis();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setFile(file);
      setVideoSrc(URL.createObjectURL(file));
      setStatus("idle");
      setResult(null);
      setProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [] },
    maxFiles: 1,
  });

  const runAnalysis = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setStatus("analyzing");
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    
    if (!ctx) return;

    // Wait for metadata
    if (video.readyState < 1) {
      await new Promise(r => { video.onloadedmetadata = r; });
    }

    const duration = video.duration;
    const interval = 1; // Analyze every 1 second
    let currentTime = 0;
    const results: { score: number; isFake: boolean }[] = [];

    // Setup canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    try {
      while (currentTime < duration) {
        // Seek
        video.currentTime = currentTime;
        await new Promise(r => { video.onseeked = r; });
        
        // Draw & Analyze
        ctx.drawImage(video, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const frameResult = analyzeFrame(imageData);
        
        results.push({ score: frameResult.score, isFake: frameResult.isDeepfake });
        
        // Update progress
        currentTime += interval;
        setProgress(Math.min(95, Math.round((currentTime / duration) * 100)));
      }

      // Aggregate results
      const deepfakeCount = results.filter(r => r.isFake).length;
      const totalFrames = results.length;
      const isDeepfake = deepfakeCount > (totalFrames * 0.3); // Threshold: >30% suspicious frames
      const avgScore = results.reduce((acc, curr) => acc + curr.score, 0) / totalFrames;
      
      const finalConfidence = isDeepfake ? avgScore : (100 - avgScore);

      setResult({ isDeepfake, confidence: finalConfidence });
      setProgress(100);
      setStatus("complete");

      // Save to DB
      createAnalysis.mutate({
        type: "video",
        fileName: file?.name || "upload.mp4",
        result: isDeepfake ? "Deepfake" : "Authentic",
        confidence: Math.round(finalConfidence),
        frameCount: totalFrames,
        details: {
          framesAnalyzed: totalFrames,
          anomaliesDetected: deepfakeCount,
          timeline: results.map((r, i) => ({ time: i * interval, score: r.score }))
        }
      });
      
      toast({
        title: "Analysis Complete",
        description: `Video processed successfully. Detected: ${isDeepfake ? "Deepfake" : "Authentic"}`,
      });

    } catch (error) {
      console.error(error);
      setStatus("error");
      toast({ title: "Analysis Failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Video Forensic Analysis</h2>
        <p className="text-muted-foreground">Upload media to detect manipulation artifacts</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          {/* Upload Area */}
          <div 
            {...getRootProps()} 
            className={`
              border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200
              ${isDragActive ? "border-primary bg-primary/5" : "border-slate-300 hover:border-primary dark:border-slate-700"}
              ${file ? "bg-slate-50 dark:bg-slate-900" : ""}
            `}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full">
                <UploadCloud className="w-8 h-8 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-lg">
                  {file ? file.name : "Click to upload or drag and drop"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  MP4, AVI, MOV supported (max 50MB)
                </p>
              </div>
            </div>
          </div>

          {/* Analysis Controls */}
          <AnimatePresence>
            {file && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-4"
              >
                <Button 
                  size="lg" 
                  className="w-full" 
                  onClick={runAnalysis}
                  disabled={status === "analyzing" || status === "complete"}
                >
                  {status === "analyzing" ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing Video...
                    </>
                  ) : status === "complete" ? (
                    "Analysis Complete"
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" /> Start Forensic Analysis
                    </>
                  )}
                </Button>

                {(status === "analyzing" || status === "complete") && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Scanning frames...</span>
                      <span>{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Results Area */}
        <div className="space-y-6">
          {videoSrc && (
            <Card className="overflow-hidden bg-slate-950 border-slate-800">
              <div className="relative aspect-video bg-black">
                <video 
                  ref={videoRef}
                  src={videoSrc} 
                  className="w-full h-full object-contain"
                  controls={status !== "analyzing"}
                  muted
                />
                {/* Hidden canvas for processing */}
                <canvas ref={canvasRef} className="hidden" />
              </div>
              
              <CardContent className="p-6">
                {status === "complete" && result ? (
                  <div className="text-center space-y-4 animate-in zoom-in-50 duration-300">
                    <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Analysis Result</h3>
                    <div className="flex justify-center">
                       <ResultBadge 
                        result={result.isDeepfake ? "Deepfake" : "Authentic"} 
                        confidence={result.confidence}
                        size="lg"
                      />
                    </div>
                    <p className="text-sm text-slate-400">
                      Based on frame-by-frame artifact analysis.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-500 gap-2">
                    <Video className="w-8 h-8 opacity-20" />
                    <p>Video preview</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {status === "error" && (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5" />
              <p>An error occurred during video processing. Please try a different file.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
