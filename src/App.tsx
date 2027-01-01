import { useEffect, useRef, useState } from 'react';
import Home from './pages/Home.tsx';
import Stopwatch from './pages/Stopwatch.tsx';
import Engine from './pages/Engine.tsx';

function getRoute(): string {
  const path = window.location.pathname;
  if (path === '/stopwatch') return '/stopwatch';
  if (path === '/engine') return '/engine';
  return '/';
}

const PULL_THRESHOLD = 72;

export default function App() {
  const [route, setRoute] = useState<string>(getRoute);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const touchStartY = useRef<number | null>(null);
  const pullDistanceRef = useRef(0);

  useEffect(() => {
    const onPopState = () => setRoute(getRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    // The engine subapp runs in its own iframe document, so the pull gesture
    // stays off its route.
    if (route === '/engine') return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY.current === null || refreshing) return;
      const delta = e.touches[0].clientY - touchStartY.current;
      if (delta > 0) {
        const damped = Math.min(delta * 0.55, 110);
        pullDistanceRef.current = damped;
        setPullDistance(damped);
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      if (touchStartY.current === null) return;
      touchStartY.current = null;
      if (pullDistanceRef.current >= PULL_THRESHOLD) {
        setRefreshing(true);
        setPullDistance(PULL_THRESHOLD);
        window.location.reload();
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [refreshing, route]);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
  };

  const goHomeAndRefresh = () => {
    window.location.href = '/';
  };

  const showIndicator = pullDistance > 6 || refreshing;
  const ready = pullDistance >= PULL_THRESHOLD || refreshing;

  return (
    <>
      {showIndicator && (
        <div
          className={`pull-indicator${ready ? ' pull-indicator--ready' : ''}`}
          style={{
            transform: `translate(-50%, ${Math.min(pullDistance, 96) - 44}px)`,
            opacity: Math.min(pullDistance / 48, 1),
          }}
          aria-hidden="true"
        >
          <span className={`pull-spinner${refreshing ? ' pull-spinner--spin' : ''}`} />
        </div>
      )}

      {route === '/stopwatch' ? (
        <Stopwatch onBack={goHomeAndRefresh} />
      ) : route === '/engine' ? (
        <Engine onBack={() => navigate('/')} />
      ) : (
        <Home
          onOpenStopwatch={() => navigate('/stopwatch')}
          onOpenEngine={() => navigate('/engine')}
        />
      )}
    </>
  );
}
