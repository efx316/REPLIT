import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronUp, Zap } from "lucide-react";
import LEDController from "./LEDController";

export default function LEDTriggerButton() {
  const [isControllerOpen, setIsControllerOpen] = useState(false);

  return (
    <>
      {/* Floating LED Controller Trigger */}
      <div className="fixed bottom-6 right-6 z-40">
        {/* Click Me Tooltip */}
        <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-800/90 text-white text-xs px-2 py-1 rounded-md border border-slate-600 backdrop-blur-sm animate-pulse whitespace-nowrap">
          <span className="text-yellow-300">⚡</span> Click me!
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-600"></div>
        </div>
        
        <Button
          onClick={() => setIsControllerOpen(true)}
          className="w-12 h-12 rounded-full bg-slate-900/98 hover:bg-slate-800/98 border-2 border-yellow-400/60 hover:border-yellow-300/80 shadow-2xl group backdrop-blur-sm ring-2 ring-yellow-400/20 hover:ring-yellow-300/40"
          style={{
            boxShadow: '0 0 25px rgba(255, 215, 0, 0.4), 0 0 40px rgba(255, 215, 0, 0.1), 0 8px 32px rgba(0,0,0,0.4)',
            transition: `all var(--led-transition-speed, 0.3s)`
          }}
          data-testid="led-trigger-button"
        >
          <div className="relative flex items-center justify-center">
            <Zap 
              size={18} 
              className="text-yellow-300 group-hover:text-yellow-200 group-hover:scale-110 transition-all duration-200" 
            />
          </div>
        </Button>
      </div>

      {/* LED Controller Modal */}
      <LEDController 
        open={isControllerOpen} 
        onOpenChange={setIsControllerOpen} 
      />
    </>
  );
}