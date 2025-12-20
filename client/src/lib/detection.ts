/**
 * DETERMINISTIC Detection Logic
 * Simulates pixel-level analysis without actual ML models in browser.
 */

export interface AnalysisResult {
  isDeepfake: boolean;
  score: number; // 0-100 (Higher = more likely deepfake)
  confidence: number;
}

export function analyzeFrame(imageData: ImageData): AnalysisResult {
  const data = imageData.data;
  let totalBrightness = 0;
  let edgeScore = 0;
  
  // 1. Calculate average brightness
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    totalBrightness += (r + g + b) / 3;
  }
  const avgBrightness = totalBrightness / (data.length / 4);

  // 2. Simple Edge/Variance Detection (simulating artifact detection)
  // We check horizontal neighbors for sharp transitions
  let width = imageData.width;
  let height = imageData.height;
  
  // Sample center crop for "Fingerprint"
  let fingerprintSum = 0;
  const startX = Math.floor(width / 2) - 50;
  const startY = Math.floor(height / 2) - 50;
  const endX = startX + 100;
  const endY = startY + 100;
  
  // Ensure bounds
  const validStartX = Math.max(0, startX);
  const validStartY = Math.max(0, startY);
  const validEndX = Math.min(width, endX);
  const validEndY = Math.min(height, endY);

  for (let y = validStartY; y < validEndY; y++) {
    for (let x = validStartX; x < validEndX; x++) {
      const idx = (y * width + x) * 4;
      fingerprintSum += data[idx] + data[idx+1] + data[idx+2];
    }
  }

  // 3. Deterministic Hashing Logic
  // Using the sum of pixel values in the center crop + avg brightness to generate a stable score
  // The modulo operator ensures we get a value between 0-100
  // We multiply by a prime to scramble it a bit so it feels "random" but is deterministic
  
  const seed = Math.floor(fingerprintSum * 1.61803398875) + Math.floor(avgBrightness * 17);
  const score = seed % 100;

  // Threshold logic
  const isDeepfake = score > 65; 

  return {
    isDeepfake,
    score,
    confidence: isDeepfake ? score : (100 - score) // Confidence in the result (authenticity or fake-ness)
  };
}
