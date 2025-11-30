/**
 * Capture image from video element and convert to data URL
 */
export function captureImageFromVideo(videoElement: HTMLVideoElement): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.error('Failed to get canvas context');
      return null;
    }

    // Draw the current video frame to the canvas
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

    // Convert canvas to data URL (base64 encoded image)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    return dataUrl;
  } catch (error) {
    console.error('Error capturing image:', error);
    return null;
  }
}

/**
 * Compress image data URL to reduce size
 */
export function compressImage(dataUrl: string, quality: number = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      // Set max dimensions
      const MAX_WIDTH = 1200;
      const MAX_HEIGHT = 1600;

      let width = img.width;
      let height = img.height;

      // Calculate new dimensions while maintaining aspect ratio
      if (width > MAX_WIDTH) {
        height = (height * MAX_WIDTH) / width;
        width = MAX_WIDTH;
      }
      if (height > MAX_HEIGHT) {
        width = (width * MAX_HEIGHT) / height;
        height = MAX_HEIGHT;
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}

/**
 * Convert data URL to Blob for file upload
 */
export function dataURLtoBlob(dataUrl: string): Blob | null {
  try {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) return null;

    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);

    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }

    return new Blob([u8arr], { type: mime });
  } catch (error) {
    console.error('Error converting data URL to Blob:', error);
    return null;
  }
}

/**
 * Save image to localStorage with size limit check
 */
export function saveImageToStorage(key: string, dataUrl: string): boolean {
  try {
    // Check localStorage size (approximate)
    const size = new Blob([dataUrl]).size;
    const MAX_SIZE = 1024 * 1024 * 2; // 2MB limit

    if (size > MAX_SIZE) {
      console.warn('Image too large for localStorage, skipping save');
      return false;
    }

    localStorage.setItem(key, dataUrl);
    return true;
  } catch (error) {
    console.error('Error saving image to storage:', error);
    return false;
  }
}

/**
 * Load image from localStorage
 */
export function loadImageFromStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error('Error loading image from storage:', error);
    return null;
  }
}
