import { useRef, useEffect, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { useCreateAnalysis } from "@/hooks/use-analyses";
import { analyzeFrame } from "@/lib/detection";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ResultBadge } from "@/components/result-badge";
import { Camera, StopCircle, RefreshCw } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function WebcamPage() {
  const webcamRef = useRef<Webcam>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [currentScore, setCurrentScore] = useState<number | null>(null);
  const [isDeepfake, setIsDeepfake] = useState(false);
  const [history, setHistory] = useState<{ time: string; score: number }[]>([]);
  
  // Ref for the capture interval
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const capture = useCallback(() => {
    if (webcamRef.current && webcamRef.current.video?.readyState === 4) {
      const video = webcamRef.current.video;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = analyzeFrame(imageData);
        
        setIsDeepfake(result.isDeepfake);
        setCurrentScore(result.score);
        
        setHistory(prev => {
          const newHistory = [...prev, { time: new Date().toLocaleTimeString(), score: result.score }];
          if (newHistory.length > 20) newHistory.shift(); // Keep last 20 points
          return newHistory;
        });
      }
    }
  }, []);

  const toggleCapture = () => {
    if (isCapturing) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setIsCapturing(false);
      setCurrentScore(null);
    } else {
      setIsCapturing(true);
      setHistory([]);
      intervalRef.current = setInterval(capture, 2000); // 2 second interval
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Live Detection</h2>
          <p className="text-muted-foreground">Real-time analysis stream via webcam</p>
        </div>
        <div className="flex items-center gap-2">
          {isCapturing && (
            <span className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-600 rounded-full text-xs font-bold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-600"></span> LIVE
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Camera Feed */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="overflow-hidden border-slate-800 bg-black relative aspect-video flex items-center justify-center">
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              className="w-full h-full object-cover"
              videoConstraints={{ facingMode: "user" }}
            />
            {/* Overlay Grid */}
            {isCapturing && (
              <div className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: `linear-gradient(to right, #00ff00 1px, transparent 1px), linear-gradient(to bottom, #00ff00 1px, transparent 1px)`,
                  backgroundSize: '40px 40px'
                }}
              ></div>
            )}
          </Card>
          
          <Button 
            size="lg" 
            className={isCapturing ? "w-full bg-red-600 hover:bg-red-700" : "w-full"} 
            onClick={toggleCapture}
          >
            {isCapturing ? (
              <><StopCircle className="w-4 h-4 mr-2" /> Stop Analysis</>
            ) : (
              <><Camera className="w-4 h-4 mr-2" /> Start Live Detection</>
            )}
          </Button>
        </div>

        {/* Real-time Stats */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">Current Frame Status</h3>
            {isCapturing && currentScore !== null ? (
              <div className="space-y-6 text-center animate-in fade-in">
                 <ResultBadge 
                  result={isDeepfake ? "Deepfake" : "Authentic"} 
                  confidence={isDeepfake ? currentScore : 100 - currentScore}
                  size="lg"
                />
                
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Artifact Score</p>
                    <p className="text-2xl font-mono font-bold">{Math.round(currentScore)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Stability</p>
                    <p className="text-2xl font-mono font-bold">98%</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-[200px] flex flex-col items-center justify-center text-muted-foreground gap-2">
                <RefreshCw className="w-8 h-8 opacity-20" />
                <p>Waiting for stream...</p>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-medium mb-4">Confidence Timeline</h3>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))' }} />
                  <Area type="monotone" dataKey="score" stroke="#8884d8" fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
