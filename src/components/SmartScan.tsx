import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { X, Zap, Image as ImageIcon, RotateCcw, Check } from 'lucide-react';

const videoConstraints = {
  width: 720,
  height: 1280,
  facingMode: "environment" // Forces the back camera on mobile
};

interface SmartScanProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageSrc: string) => void;
}

export default function SmartScan({ isOpen, onClose, onCapture }: SmartScanProps) {
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Capture function
  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImgSrc(imageSrc);
    }
  }, [webcamRef]);

  // Handle the "Use Photo" action
  const handleConfirm = () => {
    if (!imgSrc) return;

    setIsProcessing(true);
    // Simulate AI processing delay for UX (1.5 seconds)
    setTimeout(() => {
      onCapture(imgSrc); // Send image back to Home Page
      setIsProcessing(false);
      setImgSrc(null); // Reset
      onClose(); // Close modal
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col h-screen w-screen">

      {/* HEADER: Close & Flash Controls */}
      <div className="absolute top-0 w-full p-6 flex justify-between items-center z-20 text-white">
        <button onClick={onClose} className="bg-black/20 backdrop-blur-md p-2 rounded-full">
          <X size={24} />
        </button>
        <div className="bg-black/20 backdrop-blur-md px-4 py-1 rounded-full text-xs font-medium tracking-wide">
          AI SCANNER ACTIVE
        </div>
        <button className="bg-black/20 backdrop-blur-md p-2 rounded-full opacity-50">
          <Zap size={24} />
        </button>
      </div>

      {/* MAIN VIEW AREA */}
      <div className="relative flex-1 bg-black flex flex-col justify-center items-center overflow-hidden">

        {imgSrc ? (
          /* 1. REVIEW MODE (After taking photo) */
          <img src={imgSrc} alt="Scanned Receipt" className="w-full h-full object-cover" />
        ) : (
          /* 2. CAMERA MODE (Live Stream) */
          <>
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={videoConstraints}
              className="absolute w-full h-full object-cover"
            />

            {/* The "Smart Guide" Overlay */}
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              {/* Darkened borders to focus attention */}
              <div className="absolute inset-0 border-[40px] border-black/50 pointer-events-none"></div>

              {/* The Glowing Emerald Box */}
              <div className="w-64 h-96 border-2 border-emerald-400 rounded-2xl relative shadow-[0_0_40px_rgba(16,185,129,0.3)]">
                {/* Corner Accents */}
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 -mt-1 -ml-1"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 -mt-1 -mr-1"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 -mb-1 -ml-1"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 -mb-1 -mr-1"></div>

                {/* Scanning Line Animation */}
                <div className="absolute top-0 left-0 w-full h-1 bg-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.8)] animate-scan opacity-50"></div>
              </div>

              <p className="absolute bottom-32 text-white/80 text-sm font-medium bg-black/40 px-3 py-1 rounded-lg backdrop-blur-sm">
                Align edges within the box
              </p>
            </div>
          </>
        )}
      </div>

      {/* FOOTER: Controls */}
      <div className="h-32 bg-black w-full flex items-center justify-around px-8 pb-4 relative z-20">

        {imgSrc ? (
          /* Controls for Review Mode */
          <>
            <button
              onClick={() => setImgSrc(null)}
              className="text-white flex flex-col items-center gap-1 text-xs opacity-80"
            >
              <RotateCcw size={24} />
              Retake
            </button>

            <button
              onClick={handleConfirm}
              className="bg-emerald-500 hover:bg-emerald-400 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-emerald-900/50 flex items-center gap-2 transition-transform active:scale-95"
            >
              {isProcessing ? 'Reading...' : 'Use Photo'}
              {!isProcessing && <Check size={20} />}
            </button>
          </>
        ) : (
          /* Controls for Camera Mode */
          <>
             <button className="text-white/50 p-4 rounded-full hover:bg-white/10 transition-colors">
               <ImageIcon size={24} />
             </button>

             {/* The Shutter Button */}
             <button
               onClick={capture}
               className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group"
             >
               <div className="w-16 h-16 bg-white rounded-full group-active:scale-90 transition-transform duration-100"></div>
             </button>

             {/* Spacer to balance layout */}
             <div className="w-14"></div>
          </>
        )}
      </div>

      {/* CSS for the scan animation */}
      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        .animate-scan {
          animation: scan 2.5s linear infinite;
        }
      `}</style>
    </div>
  );
}
