import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { 
  Power, 
  Sun, 
  CheckCircle,
  Palette,
  Lightbulb,
  Zap,
  Heart,
  Wind,
  X
} from "lucide-react";

interface LEDControllerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface LEDSettings {
  isOn: boolean;
  mode: 'color' | 'white';
  lightingEffect: 'solid' | 'colorShift' | 'pulseGlow' | 'breathe';
  hue: number;
  saturation: number;
  brightness: number;
  speed: number;
  whiteTemperature: number; // 0-100: 0=warm, 100=cool
}


export default function LEDController({ open, onOpenChange }: LEDControllerProps) {
  const [settings, setSettings] = useState<LEDSettings>({
    isOn: false,
    mode: 'color',
    lightingEffect: 'solid',
    hue: 205,
    saturation: 80,
    brightness: 75,
    speed: 3,
    whiteTemperature: 50,
  });

  // Apply LED colors to website
  const applyLEDColors = (mode: string, hue: number, saturation: number, brightness: number, speed: number, whiteTemperature: number, lightingEffect: string) => {
    const root = document.documentElement;
    
    if (mode === 'white') {
      // White light mode - accurate color temperature matching reference image
      // 0% = 12,000K (very cool blue), 100% = 1,800K (very warm amber)
      let tempHue, tempSaturation, tempLightness;
      
      // Map percentage to Kelvin temperature (12,000K to 1,800K)
      const kelvin = 12000 - (whiteTemperature / 100) * (12000 - 1800);
      
      if (kelvin >= 10000) {
        // Very cool: 10,000K+ (deep blue-white like reference)
        tempHue = 210;
        tempSaturation = 80 + ((kelvin - 10000) / 2000) * 20; // 80% to 100%
        tempLightness = 85;
      } else if (kelvin >= 6000) {
        // Cool: 6,000K-10,000K (blue-tinted white)
        const progress = (kelvin - 6000) / 4000;
        tempHue = 200 + progress * 10; // 200° to 210°
        tempSaturation = 30 + progress * 50; // 30% to 80%
        tempLightness = 90 - progress * 5; // 90% to 85%
      } else if (kelvin >= 4000) {
        // Neutral: 4,000K-6,000K (pure white to slight cool tint)
        const progress = (kelvin - 4000) / 2000;
        tempHue = 200;
        tempSaturation = progress * 30; // 0% to 30%
        tempLightness = 95 - progress * 5; // 95% to 90%
      } else if (kelvin >= 2700) {
        // Warm: 2,700K-4,000K (warm white with orange tint)
        const progress = (4000 - kelvin) / 1300;
        tempHue = 40 - progress * 10; // 40° to 30°
        tempSaturation = progress * 40; // 0% to 40%
        tempLightness = 95 - progress * 15; // 95% to 80%
      } else {
        // Very warm: 1,800K-2,700K (deep orange/amber like reference)
        const progress = (2700 - kelvin) / 900;
        tempHue = 30 - progress * 15; // 30° to 15°
        tempSaturation = 40 + progress * 60; // 40% to 100%
        tempLightness = 80 - progress * 25; // 80% to 55%
      }
      
      // Use calculated values for realistic lighting effects
      const primaryHSL = `${tempHue} ${tempSaturation}% ${Math.max(tempLightness - 20, 35)}%`;
      const accentHSL = `${tempHue} ${tempSaturation}% ${Math.max(tempLightness - 10, 45)}%`;
      const glowHSL = `${tempHue} ${Math.max(tempSaturation - 20, 0)}% ${Math.min(tempLightness + 10, 95)}%`;
      
      root.style.setProperty('--led-primary', primaryHSL);
      root.style.setProperty('--led-accent', accentHSL);
      root.style.setProperty('--led-glow', glowHSL);
    } else {
      // Color mode - use 100% saturation and fixed lightness for pure vivid colors
      const vividSaturation = 100; // Always use 100% saturation for maximum vibrancy
      
      // Use fixed lightness values to preserve pure hues
      const primaryHSL = `${hue} ${vividSaturation}% 50%`;
      const accentHSL = `${hue} ${vividSaturation}% 60%`;
      const glowHSL = `${hue} ${vividSaturation}% 70%`;
      
      root.style.setProperty('--led-primary', primaryHSL);
      root.style.setProperty('--led-accent', accentHSL);
      root.style.setProperty('--led-glow', glowHSL);
    }
    
    // Common properties - brightness now controls opacity, not lightness
    const brightnessOpacity = brightness / 100; // Convert 0-100 to 0-1 opacity
    root.style.setProperty('--led-brightness-opacity', `${brightnessOpacity}`);
    root.style.setProperty('--led-controller-speed', `${speed}s`);
    root.style.setProperty('--led-transition-speed', `${Math.max(speed * 0.15, 0.1)}s`);
    root.style.setProperty('--led-lighting-effect', lightingEffect);
    
    // Apply lighting effect classes to body
    const body = document.body;
    // Remove all existing LED effect classes
    body.classList.remove('led-solid', 'led-color-shift', 'led-pulse-glow', 'led-breathe', 'glow-soft');
    
    // Apply the current lighting effect class to all LED elements
    const ledElements = document.querySelectorAll('.glow-effect, .led-glow, .led-border, .led-pulse, .led-breathing, .led-pulse-hover, .glow-soft');
    ledElements.forEach(element => {
      // Clear any inline overrides from disableLEDEffects
      (element as HTMLElement).style.animation = '';
      (element as HTMLElement).style.boxShadow = '';
      (element as HTMLElement).style.borderColor = '';
      
      element.classList.remove('led-solid', 'led-color-shift', 'led-pulse-glow', 'led-breathe', 'glow-soft');
      switch(lightingEffect) {
        case 'solid':
          element.classList.add('led-solid');
          break;
        case 'colorShift':
          element.classList.add('led-color-shift');
          break;
        case 'pulseGlow':
          element.classList.add('led-pulse-glow');
          break;
        case 'breathe':
          element.classList.add('led-breathe');
          break;
        default:
          element.classList.add('glow-soft');
      }
    });
    
    // LED effects should NEVER change main theme colors
    // Only use LED-specific variables: --led-primary, --led-accent, --led-glow
  };

  // Load settings on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('led-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        const isOn = parsed.isOn ?? false;
        setSettings(prev => ({
          ...prev,
          isOn,
          mode: parsed.mode ?? prev.mode,
          lightingEffect: parsed.lightingEffect ?? prev.lightingEffect,
          hue: parsed.hue ?? prev.hue,
          saturation: parsed.saturation ?? prev.saturation,
          brightness: parsed.brightness ?? prev.brightness,
          speed: parsed.speed ?? prev.speed,
          whiteTemperature: parsed.whiteTemperature ?? prev.whiteTemperature,
        }));
        if (isOn) {
          applyLEDColors(
            parsed.mode ?? 'color',
            parsed.hue ?? 205, 
            parsed.saturation ?? 80, 
            parsed.brightness ?? 75, 
            parsed.speed ?? 3,
            parsed.whiteTemperature ?? 50,
            parsed.lightingEffect ?? 'solid'
          );
        } else {
          // Ensure LED effects are disabled for returning users who had it off
          disableLEDEffects();
        }
      } catch (e) {
        console.warn('Failed to parse LED settings from localStorage');
        // Ensure LED effects are disabled on parse error
        disableLEDEffects();
      }
    } else {
      // For new users (no localStorage), ensure LED effects are completely disabled
      disableLEDEffects();
    }
  }, []);

  // Function to completely disable LED effects
  const disableLEDEffects = () => {
    const root = document.documentElement;
    // Use opacity to disable LED effects instead of removing CSS variables
    root.style.setProperty('--led-brightness-opacity', '0');
    
    // Target the original LED elements and remove all effect classes
    const ledElements = document.querySelectorAll('.glow-effect, .led-glow, .led-border, .led-pulse, .led-breathing, .led-pulse-hover, .glow-soft');
    ledElements.forEach(element => {
      element.classList.remove('led-solid', 'led-color-shift', 'led-pulse-glow', 'led-breathe', 'glow-soft');
      // Force disable all LED visual effects with inline styles
      (element as HTMLElement).style.animation = 'none';
      (element as HTMLElement).style.boxShadow = 'none';
      (element as HTMLElement).style.borderColor = 'transparent';
    });
    
    // Also remove from body
    document.body.classList.remove('led-solid', 'led-color-shift', 'led-pulse-glow', 'led-breathe', 'glow-soft');
  };

  const updateSettings = (updates: Partial<LEDSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    
    if (newSettings.isOn) {
      applyLEDColors(
        newSettings.mode,
        newSettings.hue, 
        newSettings.saturation, 
        newSettings.brightness, 
        newSettings.speed,
        newSettings.whiteTemperature,
        newSettings.lightingEffect
      );
    } else {
      // Completely disable LED effects by removing CSS variables
      disableLEDEffects();
    }
    
    // Store in localStorage including isOn state
    localStorage.setItem('led-settings', JSON.stringify({ 
      mode: newSettings.mode,
      lightingEffect: newSettings.lightingEffect,
      hue: newSettings.hue, 
      saturation: newSettings.saturation, 
      brightness: newSettings.brightness, 
      speed: newSettings.speed,
      whiteTemperature: newSettings.whiteTemperature,
      isOn: newSettings.isOn 
    }));
  };


  const handleColorWheelClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const x = event.clientX - centerX;
    const y = event.clientY - centerY;
    
    // Calculate angle from center - atan2 gives angle from positive x-axis
    const angle = Math.atan2(y, x) * (180 / Math.PI);
    
    // Convert to hue where top of wheel (12 o'clock) = red (hue 0)
    // atan2(-1, 0) = -90° (top), we want this to be hue 0 → -90 + 90 = 0
    // atan2(0, 1) = 0° (right), we want this to be hue 90 → 0 + 90 = 90
    // atan2(1, 0) = 90° (bottom), we want this to be hue 180 → 90 + 90 = 180
    // atan2(0, -1) = 180° (left), we want this to be hue 270 → 180 + 90 = 270
    const hue = (angle + 90 + 360) % 360;
    
    updateSettings({
      hue: Math.round(hue),
      // Keep existing saturation setting for vivid colors
    });
  };

  const handleWhiteTemperatureWheelClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const x = event.clientX - centerX;
    const y = event.clientY - centerY;
    
    // Calculate angle from center
    const angle = Math.atan2(y, x) * (180 / Math.PI);
    
    // Convert angle to temperature value (0-100)
    // Start from top (12 o'clock) as warmest (0), clockwise to coolest (100)
    const normalizedAngle = (angle + 90 + 360) % 360;
    const whiteTemperature = Math.round((normalizedAngle / 360) * 100);
    
    updateSettings({
      whiteTemperature: whiteTemperature,
    });
  };

  if (!open) return null;

  return (
    <div className="fixed bottom-24 right-6 z-50 w-80">
      <Card className="bg-slate-900/95 border-slate-700 rounded-2xl shadow-2xl backdrop-blur-sm">
        <CardContent className="p-6">
          {/* Close Button */}
          <div className="flex justify-end mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-slate-400 hover:text-white"
              data-testid="led-controller-close"
            >
              <X size={16} />
            </Button>
          </div>

          {/* Top Row: ON/OFF and Mode Selection */}
          <div className="flex justify-between items-center mb-6">
            <div className="text-center">
              <Button
                variant={settings.isOn ? "default" : "outline"}
                size="sm"
                onClick={() => updateSettings({ isOn: !settings.isOn })}
                className={`w-12 h-12 rounded-full ${settings.isOn ? 'bg-green-600 hover:bg-green-700' : 'bg-slate-700 hover:bg-slate-600'}`}
                data-testid="power-toggle"
              >
                <Power className="w-5 h-5" />
              </Button>
              <span className="text-xs text-slate-300 block mt-1">ON/OFF</span>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant={settings.mode === 'color' ? "default" : "outline"}
                size="sm"
                onClick={() => updateSettings({ mode: 'color' })}
                className="flex flex-col items-center gap-1 h-auto py-2 px-3"
                data-testid="color-mode"
              >
                <Palette className="w-4 h-4" />
                <span className="text-xs">COLOR</span>
              </Button>
              <Button
                variant={settings.mode === 'white' ? "default" : "outline"}
                size="sm"
                onClick={() => updateSettings({ mode: 'white' })}
                className="flex flex-col items-center gap-1 h-auto py-2 px-3"
                data-testid="white-mode"
              >
                <Lightbulb className="w-4 h-4" />
                <span className="text-xs">WHITE</span>
              </Button>
            </div>
          </div>

          {/* Center: Color Wheel or White Temperature Wheel */}
          <div className="flex justify-center mb-6">
            {settings.mode === 'color' ? (
              <div className="relative">
                <div
                  onClick={handleColorWheelClick}
                  className="w-32 h-32 rounded-full cursor-pointer border-2 border-slate-600"
                  style={{
                    background: `conic-gradient(
                      hsl(0, 80%, 60%), 
                      hsl(60, 80%, 60%), 
                      hsl(120, 80%, 60%), 
                      hsl(180, 80%, 60%), 
                      hsl(240, 80%, 60%), 
                      hsl(300, 80%, 60%), 
                      hsl(360, 80%, 60%)
                    )`
                  }}
                  data-testid="color-wheel"
                >
                  {/* Current color indicator */}
                  <div
                    className="absolute w-4 h-4 bg-white border-2 border-slate-800 rounded-full transform -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: '50%',
                      top: '50%',
                      transform: `translate(-50%, -50%) rotate(${settings.hue}deg) translateY(-48px)`,
                    }}
                  />
                  {/* Center hole */}
                  <div className="absolute inset-4 bg-slate-900 rounded-full border border-slate-600" />
                </div>
              </div>
            ) : (
              <div className="relative">
                <div
                  onClick={handleWhiteTemperatureWheelClick}
                  className="w-32 h-32 rounded-full cursor-pointer border-2 border-slate-600"
                  style={{
                    background: `conic-gradient(
                      hsl(200, 100%, 85%),
                      hsl(210, 100%, 80%),
                      hsl(220, 80%, 85%),
                      hsl(0, 0%, 95%),
                      hsl(0, 0%, 98%),
                      hsl(50, 30%, 90%),
                      hsl(40, 60%, 80%),
                      hsl(30, 80%, 70%),
                      hsl(25, 90%, 65%),
                      hsl(20, 100%, 60%),
                      hsl(15, 100%, 55%),
                      hsl(200, 100%, 85%)
                    )`
                  }}
                  data-testid="white-temperature-wheel"
                >
                  {/* Current temperature indicator */}
                  <div
                    className="absolute w-4 h-4 bg-white border-2 border-slate-800 rounded-full transform -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: '50%',
                      top: '50%',
                      transform: `translate(-50%, -50%) rotate(${(settings.whiteTemperature / 100) * 360}deg) translateY(-48px)`,
                    }}
                  />
                  {/* Center hole */}
                  <div className="absolute inset-4 bg-slate-900 rounded-full border border-slate-600" />
                </div>
              </div>
            )}
          </div>


          {/* Lighting Effects */}
          <div className="flex justify-center gap-2 mb-6">
            <Button
              variant={settings.lightingEffect === 'solid' ? "default" : "outline"}
              size="sm"
              onClick={() => updateSettings({ lightingEffect: 'solid' })}
              className="flex flex-col items-center gap-1 h-auto py-2 px-2"
              data-testid="solid-effect"
            >
              <div className="w-3 h-3 bg-current rounded-full" />
              <span className="text-xs">SOLID</span>
            </Button>
            <Button
              variant={settings.lightingEffect === 'colorShift' ? "default" : "outline"}
              size="sm"
              onClick={() => updateSettings({ lightingEffect: 'colorShift' })}
              className="flex flex-col items-center gap-1 h-auto py-2 px-2"
              data-testid="colorshift-effect"
            >
              <Palette className="w-3 h-3" />
              <span className="text-xs">SHIFT</span>
            </Button>
            <Button
              variant={settings.lightingEffect === 'pulseGlow' ? "default" : "outline"}
              size="sm"
              onClick={() => updateSettings({ lightingEffect: 'pulseGlow' })}
              className="flex flex-col items-center gap-1 h-auto py-2 px-2"
              data-testid="pulse-effect"
            >
              <Zap className="w-3 h-3" />
              <span className="text-xs">PULSE</span>
            </Button>
            <Button
              variant={settings.lightingEffect === 'breathe' ? "default" : "outline"}
              size="sm"
              onClick={() => updateSettings({ lightingEffect: 'breathe' })}
              className="flex flex-col items-center gap-1 h-auto py-2 px-2"
              data-testid="breathe-effect"
            >
              <Wind className="w-3 h-3" />
              <span className="text-xs">BREATHE</span>
            </Button>
          </div>

          {/* Bottom Row: BRIGHTNESS and SPEED */}
          <div className="flex justify-center gap-8">
            <div className="flex flex-col items-center w-24">
              <Sun className="w-4 h-4 mb-1 text-yellow-400" />
              <span className="text-xs text-slate-300 mb-1">BRIGHT</span>
              <Slider
                value={[settings.brightness]}
                onValueChange={([value]) => updateSettings({ brightness: value })}
                max={100}
                step={1}
                className="w-full"
                data-testid="brightness-slider"
              />
            </div>
            <div className="flex flex-col items-center w-24">
              <CheckCircle className="w-4 h-4 mb-1" />
              <span className="text-xs text-slate-300 mb-1">SPEED</span>
              <Slider
                value={[6 - settings.speed]}
                onValueChange={([value]) => updateSettings({ speed: 6 - value })}
                min={1}
                max={5}
                step={0.5}
                className="w-full"
                data-testid="speed-slider"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}