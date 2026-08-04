import React, { useEffect, useState } from 'react';
import { Bell, PauseCircle } from 'lucide-react';

export default function AlertOverlay() {
  const [alertQueue, setAlertQueue] = useState([]);
  const [currentAlert, setCurrentAlert] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isFloating, setIsFloating] = useState(false);

  const currentAlertRef = React.useRef(null);
  useEffect(() => {
    currentAlertRef.current = currentAlert;
  }, [currentAlert]);

  useEffect(() => {
    let unsubscribe;
    if (window.api && window.api.onShowAlertAnimation) {
      unsubscribe = window.api.onShowAlertAnimation((data) => {
        setAlertQueue(prev => {
          // Deduplicate incoming tasks by _id to avoid showing the same task twice
          if (prev.some(t => t._id === data._id)) return prev;
          if (currentAlertRef.current && currentAlertRef.current._id === data._id) return prev;
          return [...prev, data];
        });
      });
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!currentAlert && alertQueue.length > 0) {
      const nextAlert = alertQueue[0];
      setAlertQueue(prev => prev.slice(1));
      setCurrentAlert(nextAlert);
      
      setTimeout(() => {
        setIsVisible(true);
        // Start floating after the 2-second entrance animation finishes
        setTimeout(() => setIsFloating(true), 2000);
      }, 50);

      const timer = setTimeout(() => {
        closeCurrentAlert(false);
      }, 8000); // Increased from 4500 to 8000 for longer reading time

      
      window.currentAlertTimer = timer;
    }
  }, [alertQueue, currentAlert]);

  const closeCurrentAlert = (shouldPauseRepeat) => {
    setIsFloating(false);
    setIsVisible(false);
    
    if (shouldPauseRepeat && currentAlert && currentAlert._id && window.api && window.api.updateTask) {
      window.api.updateTask(currentAlert._id, { 'repeatConfig.unit': 'none', hasAlerted: true });
    }

    setTimeout(() => {
      setCurrentAlert(null);
      setAlertQueue(prev => {
        if (prev.length === 0 && window.api && window.api.dismissAlert) {
           window.api.dismissAlert();
        }
        return prev;
      });
    }, 700);
  };

  const handleDismissClick = () => {
    if (window.currentAlertTimer) clearTimeout(window.currentAlertTimer);
    closeCurrentAlert(false); // Default click just dismisses, doesn't pause
  };

  const handlePauseClick = (e) => {
    e.stopPropagation(); // Prevent trigger of handleDismissClick
    if (window.currentAlertTimer) clearTimeout(window.currentAlertTimer);
    closeCurrentAlert(true); // Explicitly pause repeat
  };

  const handleMouseEnter = () => {
    if (window.api && window.api.setIgnoreMouseEvents) {
      window.api.setIgnoreMouseEvents(false);
    }
  };

  const handleMouseLeave = () => {
    if (window.api && window.api.setIgnoreMouseEvents) {
      window.api.setIgnoreMouseEvents(true, { forward: true });
    }
  };

  if (!currentAlert) return null;

  return (
    <div 
      className="w-screen h-screen flex justify-center items-center overflow-hidden pointer-events-none"
    >
      <div 
        onClick={(e) => { e.stopPropagation(); handleDismissClick(); }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`
          pointer-events-auto relative flex flex-col items-center justify-start max-w-[90vw]
          transform transition-all duration-2000 ease-in-out cursor-pointer drop-shadow-2xl
          ${isVisible ? 'translate-y-0 opacity-100' : 'opacity-0 -translate-y-full'}
          ${isFloating ? 'animate-float' : ''}
        `}
      >
        {/* Layer 1: Balloon (Fixed Width to prevent distortion) */}
        <div 
          className="shrink-0 z-10 select-none"
          style={{
            width: "250px",
            height: "274px",
            backgroundImage: "url('./alert-bg2.png')",
            backgroundSize: "250px 375px",
            backgroundPosition: "top center",
            backgroundRepeat: "no-repeat"
          }} 
        />

        {/* Layer 2: Banner (Dynamic Width to stretch horizontally) */}
        <div 
          className="relative flex flex-col items-center justify-center text-center -mt-2 z-0"
          style={{
            borderImageSource: "url('./alert-bg2.png')",
            borderImageSlice: "73% 20% 8% 20% fill",
            borderImageRepeat: "stretch",
            borderStyle: "solid",
            borderTopWidth: "0",
            borderRightWidth: "50px",
            borderBottomWidth: "30px",
            borderLeftWidth: "50px",
            borderColor: "transparent",
            minWidth: "280px",
            width: "max-content",
            maxWidth: "90vw",
            color: "#5c3a21"
          }}
        >
          <div className="flex-1 flex flex-col items-center justify-center w-full px-8 sm:px-12 pt-12 pb-4">
            <p className="text-sm sm:text-base font-bold leading-tight text-center wrap-break-word w-full max-w-full">
              {currentAlert.title}
            </p>
            {currentAlert.notes && (
              <p className="text-[10px] sm:text-xs opacity-80 mt-1 text-center wrap-break-word w-full max-w-full">
                {currentAlert.notes}
              </p>
            )}
          </div>

          {!currentAlert.isEarlyAlert && (
            <button 
              onClick={handlePauseClick}
              className="mt-2 shrink-0 bg-[#5c3a21] text-[#f4e4c1] px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase hover:bg-[#3d2514] transition-colors flex items-center justify-center gap-1 shadow-md w-max mx-auto"
            >
              <PauseCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Pause
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
