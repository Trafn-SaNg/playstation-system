'use client';

import { useLayoutEffect } from 'react';

const REVEAL_SELECTOR = '[data-reveal]';

export function MotionRuntime() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      root.classList.add('motion-reduced');
      return () => root.classList.remove('motion-reduced');
    }

    root.classList.add('motion-enabled');
    const observed = new WeakSet<HTMLElement>();
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (!(entry.target instanceof window.HTMLElement)) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    const observe = (element: HTMLElement) => {
      if (observed.has(element)) return;
      observed.add(element);
      revealObserver.observe(element);
    };

    const scan = (node: Document | HTMLElement) => {
      if (node instanceof window.HTMLElement && node.matches(REVEAL_SELECTOR)) observe(node);
      node.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach(observe);
    };

    scan(document);
    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof window.HTMLElement) scan(node);
        });
      });
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const precisePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let pointerFrame = 0;
    let latestPointer: PointerEvent | null = null;
    const updateSpotlight = () => {
      pointerFrame = 0;
      const event = latestPointer;
      if (!event || !(event.target instanceof window.Element)) return;
      const target = event.target.closest<HTMLElement>('[data-spotlight]');
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      target.style.setProperty('--spot-x', `${event.clientX - bounds.left}px`);
      target.style.setProperty('--spot-y', `${event.clientY - bounds.top}px`);
    };
    const onPointerMove = (event: PointerEvent) => {
      latestPointer = event;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(updateSpotlight);
    };
    if (precisePointer.matches) {
      document.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    return () => {
      root.classList.remove('motion-enabled');
      revealObserver.disconnect();
      mutationObserver.disconnect();
      if (precisePointer.matches) {
        document.removeEventListener('pointermove', onPointerMove);
      }
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
    };
  }, []);

  return null;
}
