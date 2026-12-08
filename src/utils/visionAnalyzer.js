// ============================================================================
// ResapWatch Client-Side Image Compression & Optical Vision Analyzer
// Performs real canvas pixel analysis on user-uploaded well photographs.
// ============================================================================

/**
 * Compress an uploaded image File into a compact JPEG Data URL for storage & analysis.
 */
export function compressUploadedImage(file, maxDimension = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode uploaded image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          dataUrl,
          width,
          height,
          fileName: file.name,
          fileSizeKb: Math.round((dataUrl.length * 3) / 4 / 1024)
        });
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Analyze an uploaded well photograph using canvas pixel & edge telemetry.
 * Returns classification, detectedIssue, category, confidence, features, and recommendation.
 */
export function analyzeWellImage(imageDataUrl) {
  return new Promise((resolve, reject) => {
    if (!imageDataUrl) {
      reject(new Error('No image provided for AI analysis.'));
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Unable to load image for optical inference.'));
    img.onload = () => {
      const sampleSize = 192;
      const canvas = document.createElement('canvas');
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

      const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);
      const totalPixels = sampleSize * sampleSize;

      let darkSludgeCount = 0;
      let brownFoliageCount = 0;
      let greenCleanCount = 0;
      let neutralConcreteCount = 0;
      let waterReflectCount = 0;
      let brightExposureCount = 0;
      let lumSum = 0;
      let edgeSum = 0;

      for (let y = 0; y < sampleSize; y++) {
        for (let x = 0; x < sampleSize; x++) {
          const idx = (y * sampleSize + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
          lumSum += lum;

          if (lum > 238) {
            brightExposureCount++;
          }

          // Edge texture gradient
          if (x < sampleSize - 1 && y < sampleSize - 1) {
            const rightIdx = idx + 4;
            const downIdx = idx + sampleSize * 4;
            const lumR = 0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
            const lumD = 0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
            edgeSum += Math.abs(lum - lumR) + Math.abs(lum - lumD);
          }

          // Color segmentation
          if (lum < 68 && r >= b * 0.9) {
            darkSludgeCount++;
          } else if (r > g * 1.12 && r > b * 1.25 && lum >= 55 && lum <= 205 && sat > 0.22) {
            brownFoliageCount++;
          } else if (g > r * 1.08 && g > b * 1.08 && sat > 0.18) {
            greenCleanCount++;
          } else if ((b >= r * 1.06 && b >= g * 0.98 && lum > 80) || (lum > 185 && sat < 0.12 && Math.abs(r - b) < 18)) {
            waterReflectCount++;
          } else if (sat < 0.18 && lum >= 75 && lum <= 210) {
            neutralConcreteCount++;
          }
        }
      }

      const darkPct = (darkSludgeCount / totalPixels) * 100;
      const foliagePct = (brownFoliageCount / totalPixels) * 100;
      const greenPct = (greenCleanCount / totalPixels) * 100;
      const concretePct = (neutralConcreteCount / totalPixels) * 100;
      const waterPct = (waterReflectCount / totalPixels) * 100;
      const avgLum = lumSum / totalPixels;
      const avgEdge = edgeSum / totalPixels;

      const debrisScore = darkPct * 0.95 + foliagePct * 1.15;
      const cleanScore = greenPct * 1.05 + concretePct * 0.72;
      const pondingScore = waterPct * 0.85 + (brightExposureCount / totalPixels) * 40;

      let classification = 'Visible Blockage';
      let detectedIssue = 'Intake Obstruction & Organic Sediment Build-up';
      let severity = 'High';
      let confidenceScore = 88.5;
      let recommendation = '';
      const features = [];

      if (avgLum < 38 || avgLum > 232 || avgEdge < 6) {
        classification = 'Unclear';
        detectedIssue = 'Low Optical Visibility / Ambiguous Aperture Frame';
        severity = 'Medium';
        confidenceScore = Math.max(52.0, Math.min(74.5, 62 + avgEdge * 0.6));
        recommendation =
          'Assign Field Inspector to verify surface inlet condition in person and capture an evenly lit close-up aperture photo.';
        features.push(`Mean scene luminance measured at ${avgLum.toFixed(0)}/255 (sub-optimal contrast)`);
        features.push(`Texture edge clarity index: ${avgEdge.toFixed(1)} (field re-check recommended)`);
      } else if (debrisScore > cleanScore * 0.92 && (darkPct > 16 || foliagePct > 14)) {
        classification = 'Visible Blockage';
        severity = debrisScore > 48 ? 'High' : 'Medium';
        confidenceScore = Math.min(97.8, Math.max(79.4, 78 + (debrisScore - cleanScore * 0.45) * 0.32));

        if (foliagePct >= darkPct) {
          detectedIssue = 'Surface Grate Clogged by Dry Foliage & Litter';
          recommendation =
            'Clear surface leaf accumulation and organic litter from grate slots, then verify rainwater intake velocity.';
          features.push(`Dry leaf / organic litter color signature across ${foliagePct.toFixed(1)}% of aperture`);
        } else {
          detectedIssue = 'Heavy Wet Sludge & Sediment Obstruction';
          recommendation =
            'Schedule URC sediment dredging & high-pressure flushing after inspector confirms chamber silt depth.';
          features.push(`Dense dark mud / sediment coverage detected across ${darkPct.toFixed(1)}% of frame`);
        }

        if (waterPct > 12) {
          features.push(`Surface moisture / standing water glare detected (${waterPct.toFixed(1)}%)`);
        } else {
          features.push(`Aperture texture irregularity index measured at ${avgEdge.toFixed(1)}`);
        }
      } else if (pondingScore > 36 && waterPct > 24 && concretePct > 15) {
        classification = 'Unclear';
        detectedIssue = 'Suspected Surface Water Ponding / Submerged Grate';
        severity = 'Medium';
        confidenceScore = Math.min(82.0, Math.max(61.5, 60 + waterPct * 0.45));
        recommendation =
          'Dispatch Field Inspector to check whether infiltration rate is restricted below the standing water surface.';
        features.push(`High specular / standing water indicator across ${waterPct.toFixed(1)}% of surface`);
        features.push(`Submerged structure requires physical depth gauge verification`);
      } else {
        classification = 'No Visible Blockage';
        detectedIssue = 'Clean & Unobstructed Infiltration Aperture';
        severity = 'Low';
        confidenceScore = Math.min(98.4, Math.max(82.0, 80 + (cleanScore - debrisScore * 0.35) * 0.25));
        recommendation =
          'No urgent clearing required. Keep well under scheduled routine basin monitoring.';
        features.push(`Clean concrete/grate surface structure (${concretePct.toFixed(1)}% clear neutral zone)`);
        if (greenPct > 8) {
          features.push(`Unobstructed vegetative perimeter observed (${greenPct.toFixed(1)}%)`);
        } else {
          features.push(`Low surface debris density (${(darkPct + foliagePct).toFixed(1)}% minor residue)`);
        }
      }

      const confidence = `${confidenceScore.toFixed(1)}%`;

      resolve({
        classification,
        detectedIssue,
        category: classification,
        severity,
        confidence,
        confidenceScore: Number(confidenceScore.toFixed(1)),
        features,
        recommendation,
        notesDraft: `AI Vision (${confidence}): ${detectedIssue}. ${recommendation}`,
        telemetryMetrics: {
          sludgePct: Number(darkPct.toFixed(1)),
          foliagePct: Number(foliagePct.toFixed(1)),
          cleanPct: Number((greenPct + concretePct).toFixed(1)),
          waterPct: Number(waterPct.toFixed(1)),
          edgeClarity: Number(avgEdge.toFixed(1))
        }
      });
    };
    img.src = imageDataUrl;
  });
}
