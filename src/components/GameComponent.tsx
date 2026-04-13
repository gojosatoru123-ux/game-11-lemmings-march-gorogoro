import React, { useEffect, useRef, useState, memo } from 'react';
import { Controls } from '../game/Controls.js';
import { PlayField } from '../game/PlayField.js';
import { Game } from '../game/Game.js';
import { Renderer } from '../game/Renderer.js';

const GameCanvas = memo(() => {
  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}>
      <div id="bg" style={{
        width: '100%', margin: 0, position: 'absolute', top: 0, left: 0,
        background: 'linear-gradient( #013, #213, #413, #813, #e73)'
      }}></div>
      <canvas id="c" style={{ width: '100%', margin: 0, position: 'absolute', top: 0, left: 0, imageRendering: 'pixelated' }}></canvas>
      <canvas id="o" style={{ width: '100%', margin: 0, position: 'absolute', top: 0, left: 0, imageRendering: 'pixelated' }}></canvas>
      <div id="cover" style={{
        width: '100%', margin: 0, position: 'absolute', top: '-2048px', left: 0,
        background: 'rgba(0,0,0,.6)'
      }}>
        <div id="endImageContainer" style={{
          width: '160px', height: '80px', top: '88px', left: '50%',
          marginLeft: '-80px', overflow: 'hidden', position: 'absolute'
        }}>
          <img id="endImage" alt="End" style={{ display: 'block', position: 'absolute', width: '100%', height: '200%', top: '-100%' }} />
        </div>
        <canvas id="introText" style={{ width: '100%', margin: 0, position: 'absolute', top: 'auto', bottom: 0, left: 0 }}></canvas>
      </div>
      <img id="s" alt="Sprites" style={{ display: 'none' }} />
      <img id="noise" alt="Noise" style={{ display: 'none' }} />
    </div>
  );
});

export function GameComponent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    
    const loadImages = async () => {
      // Use the images from the public directory
      const noiseImg = document.getElementById('noise') as HTMLImageElement;
      const spritesImg = document.getElementById('s') as HTMLImageElement;
      const levelEndImg = document.getElementById('endImage') as HTMLImageElement;

      if (!noiseImg || !spritesImg || !levelEndImg) {
        setTimeout(loadImages, 100);
        return;
      }

      noiseImg.src = '/noise.png';
      spritesImg.src = '/sprites.png';
      levelEndImg.src = '/levelEnd.png';

      let loadedCount = 0;
      const checkLoaded = () => {
        loadedCount++;
        if (loadedCount === 3) {
          setImagesLoaded(true);
        }
      };

      const handleError = () => {
        // Fallback if images are missing
        console.warn('Images not found in public directory. Using placeholders.');
        const createPlaceholder = (w: number, h: number, color: string) => {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, w, h);
          }
          return canvas.toDataURL();
        };

        noiseImg.src = createPlaceholder(1024, 256, '#555');
        spritesImg.src = createPlaceholder(300, 600, 'transparent');
        levelEndImg.src = createPlaceholder(160, 160, '#222');
        setImagesLoaded(true);
      };

      noiseImg.onload = checkLoaded;
      spritesImg.onload = checkLoaded;
      levelEndImg.onload = checkLoaded;

      noiseImg.onerror = handleError;
      spritesImg.onerror = handleError;
      levelEndImg.onerror = handleError;
    };

    loadImages();
    
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const handleStart = async () => {
    if (isMobile && containerRef.current) {
      try {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          await (containerRef.current as any).webkitRequestFullscreen();
        }
        
        if (window.screen && window.screen.orientation && (window.screen.orientation as any).lock) {
          await (window.screen.orientation as any).lock('landscape').catch((e: any) => console.warn('Orientation lock failed', e));
        }
      } catch (err) {
        console.error("Error attempting to enable fullscreen:", err);
      }
    }
    setHasStarted(true);
  };

  useEffect(() => {
    if (!imagesLoaded || !hasStarted) return;

    let controls = new Controls();
    let showTrapOnHover = true;

    const handleTouchStart = (e: TouchEvent) => controls.onTouchStart(e);
    const handleTouchEnd = (e: TouchEvent) => controls.onTouchEnd(e);
    const handleTouchMove = (e: TouchEvent) => controls.onTouchMove(e);
    const handleMouseDown = (e: MouseEvent) => controls.onMouseDown(e);
    const handleMouseUp = (e: MouseEvent) => controls.onMouseUp(e);
    const handleMouseMove = (e: MouseEvent) => controls.onMouseMove(e);
    const handleKeyDown = (e: KeyboardEvent) => controls.onKeyDown(e);
    const handleKeyUp = (e: KeyboardEvent) => controls.onKeyUp(e);

    if ('ontouchstart' in document.documentElement) {
      document.addEventListener('touchstart', handleTouchStart, { passive: false });
      document.addEventListener('touchend', handleTouchEnd, { passive: false });
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      showTrapOnHover = false;
      controls.scrollOnSwipe = true;
    } else {
      document.addEventListener('mousedown', handleMouseDown);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('mousemove', handleMouseMove);
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    let recordedDataString = localStorage.getItem("LemmingsData") || localStorage.getItem("WeaselsData");
    let recordedData = {};
    if (recordedDataString) {
      try {
        recordedData = JSON.parse(recordedDataString);
      } catch (e) {}
    }

    const noiseImg = document.getElementById("noise") as HTMLImageElement;
    let playField = new PlayField(noiseImg);
    let game = new Game(controls, playField, recordedData);
    
    let renderer = new Renderer(
      document.getElementById("c"), 
      document.getElementById("o"), 
      document.getElementById("bg"), 
      document.getElementById("cover"), 
      document.getElementById("s"),
      document.getElementById("introText"), 
      game, 
      showTrapOnHover
    );

    const handleResize = () => {
      setTimeout(() => renderer.resizeWindow(), 100);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    playField.create(renderer.getSceneryImageData(), renderer.sceneryCanvas.width, renderer.sceneryCanvas.height);

    game.world.addExplosionListener(renderer);
    game.setRenderer(renderer);
    game.init();

    return () => {
      game.destroy();
      if ('ontouchstart' in document.documentElement) {
        document.removeEventListener('touchstart', handleTouchStart);
        document.removeEventListener('touchend', handleTouchEnd);
        document.removeEventListener('touchmove', handleTouchMove);
      } else {
        document.removeEventListener('mousedown', handleMouseDown);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('mousemove', handleMouseMove);
      }
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [imagesLoaded, hasStarted]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#000' }}>
      {isMobile && isPortrait && (
        <div 
          style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            background: '#000', zIndex: 2000, color: 'white'
          }}
        >
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '20px', animation: 'rotate 2s infinite ease-in-out' }}>
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
            <line x1="12" y1="18" x2="12.01" y2="18"></line>
          </svg>
          <style>
            {`
              @keyframes rotate {
                0% { transform: rotate(0deg); }
                50% { transform: rotate(-90deg); }
                100% { transform: rotate(-90deg); }
              }
            `}
          </style>
          <h2 style={{ fontSize: '1.5rem', textAlign: 'center', padding: '0 20px' }}>Please rotate your device to landscape mode</h2>
        </div>
      )}

      {!hasStarted && imagesLoaded && (!isMobile || !isPortrait) && (
        <div 
          style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            background: 'rgba(0,0,0,0.8)', zIndex: 1000, color: 'white', cursor: 'pointer'
          }}
          onClick={handleStart}
        >
          <h1 style={{ fontSize: '2rem', marginBottom: '1rem', textAlign: 'center' }}>Lemmings: Strategy Puzzle</h1>
          <p style={{ fontSize: '1.2rem', marginBottom: '2rem', textAlign: 'center' }}>
            {isMobile ? 'Tap to play in Fullscreen Landscape' : 'Click to Start'}
          </p>
          <button 
            style={{ 
              padding: '15px 30px', fontSize: '1.5rem', background: '#4CAF50', 
              color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer',
              boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
            }}
          >
            PLAY
          </button>
        </div>
      )}
      
      <div style={{ display: hasStarted ? 'block' : 'none', width: '100%', height: '100%' }}>
        <GameCanvas />
      </div>
    </div>
  );
}
