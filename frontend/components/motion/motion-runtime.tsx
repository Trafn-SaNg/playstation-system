'use client';

import { useLayoutEffect } from 'react';

const REVEAL_SELECTOR = '[data-reveal]';
const STAGGER_SELECTOR = '.motion-stagger';
const PARALLAX_SELECTOR = '[data-parallax], .motion-parallax';
const HEADER_SELECTOR = '.tech-header';

function numberAttribute(element: HTMLElement, name: string, fallback: number) {
  const value = Number(element.dataset[name]);
  return Number.isFinite(value) ? value : fallback;
}

export function MotionRuntime() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const precisePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const observed = new WeakSet<HTMLElement>();
    const staggerObserved = new WeakSet<HTMLElement>();
    const parallaxElements = new Set<HTMLElement>();
    const headers = new Set<HTMLElement>();
    const progressBars = new Set<HTMLElement>();
    let pointerFrame = 0;
    let scrollFrame = 0;
    let latestPointer: PointerEvent | null = null;
    let activeTilt: HTMLElement | null = null;
    let activeMagnetic: HTMLElement | null = null;
    let pointerListening = false;

    const isInsideViewport = (element: HTMLElement) => {
      const bounds = element.getBoundingClientRect();
      return (
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.bottom >= 0 &&
        bounds.right >= 0 &&
        bounds.top <= window.innerHeight &&
        bounds.left <= window.innerWidth
      );
    };

    const setMotionMode = () => {
      root.classList.toggle('motion-reduced', reducedMotion.matches);
      root.classList.toggle(
        'motion-enabled',
        !reducedMotion.matches && 'IntersectionObserver' in window,
      );
    };

    const revealObserver =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries, observer) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
              });
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
          )
        : null;

    const staggerObserver =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries, observer) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) return;
                entry.target.classList.add('is-stagger-visible');
                observer.unobserve(entry.target);
              });
            },
            { rootMargin: '0px 0px -5% 0px', threshold: 0.04 },
          )
        : null;

    const observeReveal = (element: HTMLElement) => {
      if (observed.has(element)) return;
      observed.add(element);
      if (!revealObserver || reducedMotion.matches || isInsideViewport(element)) {
        element.classList.add('is-visible');
      } else {
        revealObserver.observe(element);
      }
    };

    const observeStagger = (element: HTMLElement) => {
      Array.from(element.children).forEach((child, index) => {
        if (!(child instanceof HTMLElement)) return;
        child.style.setProperty('--stagger-index', String(Math.min(index, 12)));
        if (child.matches(REVEAL_SELECTOR) && !child.dataset.revealDelay) {
          child.style.setProperty('--reveal-delay', `${Math.min(index, 8) * 55}ms`);
        }
      });
      if (staggerObserved.has(element)) return;
      staggerObserved.add(element);
      if (!staggerObserver || reducedMotion.matches || isInsideViewport(element)) {
        element.classList.add('is-stagger-visible');
      } else {
        staggerObserver.observe(element);
      }
    };

    const scan = (node: Document | HTMLElement) => {
      if (node instanceof HTMLElement) {
        if (node.matches(REVEAL_SELECTOR)) observeReveal(node);
        if (node.matches(STAGGER_SELECTOR)) observeStagger(node);
        if (node.matches(PARALLAX_SELECTOR)) parallaxElements.add(node);
        if (node.matches(HEADER_SELECTOR)) headers.add(node);
        if (node.matches('.site-scroll-progress')) progressBars.add(node);
      }
      node.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach(observeReveal);
      node.querySelectorAll<HTMLElement>(STAGGER_SELECTOR).forEach(observeStagger);
      node.querySelectorAll<HTMLElement>(PARALLAX_SELECTOR).forEach((element) =>
        parallaxElements.add(element),
      );
      node.querySelectorAll<HTMLElement>(HEADER_SELECTOR).forEach((element) => headers.add(element));
      node
        .querySelectorAll<HTMLElement>('.site-scroll-progress')
        .forEach((element) => progressBars.add(element));
    };

    const clearPointerTarget = (element: HTMLElement | null) => {
      if (!element) return;
      element.style.removeProperty('--motion-rotate-x');
      element.style.removeProperty('--motion-rotate-y');
      element.style.removeProperty('--motion-shift-x');
      element.style.removeProperty('--motion-shift-y');
    };

    const updatePointer = () => {
      pointerFrame = 0;
      const event = latestPointer;
      if (
        !event ||
        reducedMotion.matches ||
        !precisePointer.matches ||
        !(event.target instanceof Element)
      )
        return;

      const spotlight = event.target.closest<HTMLElement>('[data-spotlight]');
      if (spotlight) {
        const bounds = spotlight.getBoundingClientRect();
        spotlight.style.setProperty('--spot-x', `${event.clientX - bounds.left}px`);
        spotlight.style.setProperty('--spot-y', `${event.clientY - bounds.top}px`);
      }

      const tilt = event.target.closest<HTMLElement>('[data-tilt], .motion-tilt');
      if (activeTilt && activeTilt !== tilt) clearPointerTarget(activeTilt);
      activeTilt = tilt;
      if (tilt) {
        const bounds = tilt.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
        const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
        const strength = numberAttribute(tilt, 'tilt', 4);
        tilt.style.setProperty('--motion-rotate-x', `${(-y * strength).toFixed(2)}deg`);
        tilt.style.setProperty('--motion-rotate-y', `${(x * strength).toFixed(2)}deg`);
      }

      const magnetic = event.target.closest<HTMLElement>('[data-magnetic], .motion-magnetic');
      if (activeMagnetic && activeMagnetic !== magnetic) clearPointerTarget(activeMagnetic);
      activeMagnetic = magnetic;
      if (magnetic) {
        const bounds = magnetic.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
        const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
        const strength = numberAttribute(magnetic, 'magnetic', 8);
        magnetic.style.setProperty('--motion-shift-x', `${(x * strength).toFixed(2)}px`);
        magnetic.style.setProperty('--motion-shift-y', `${(y * strength).toFixed(2)}px`);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      latestPointer = event;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(updatePointer);
    };

    const onPointerOut = (event: PointerEvent) => {
      const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (activeTilt && !activeTilt.contains(related)) {
        clearPointerTarget(activeTilt);
        activeTilt = null;
      }
      if (activeMagnetic && !activeMagnetic.contains(related)) {
        clearPointerTarget(activeMagnetic);
        activeMagnetic = null;
      }
    };

    const syncPointerListeners = () => {
      const shouldListen = precisePointer.matches;
      if (shouldListen === pointerListening) return;
      pointerListening = shouldListen;
      if (shouldListen) {
        document.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('pointerout', onPointerOut, { passive: true });
      } else {
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerout', onPointerOut);
        clearPointerTarget(activeTilt);
        clearPointerTarget(activeMagnetic);
        activeTilt = null;
        activeMagnetic = null;
      }
    };

    const updateScrollEffects = () => {
      scrollFrame = 0;
      const scrollTop = window.scrollY;
      const scrollRange = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, scrollTop / scrollRange));

      headers.forEach((header) => {
        if (!header.isConnected) {
          headers.delete(header);
          return;
        }
        header.dataset.scrolled = String(scrollTop > 16);
      });
      progressBars.forEach((bar) => {
        if (!bar.isConnected) {
          progressBars.delete(bar);
          return;
        }
        bar.style.setProperty('--motion-scroll-progress', String(progress));
      });
      parallaxElements.forEach((element) => {
        if (!element.isConnected) {
          parallaxElements.delete(element);
          return;
        }
        if (reducedMotion.matches) {
          element.style.removeProperty('--motion-parallax-y');
          return;
        }
        const bounds = element.getBoundingClientRect();
        const viewportCenter = window.innerHeight / 2;
        const elementCenter = bounds.top + bounds.height / 2;
        const distance = (elementCenter - viewportCenter) / Math.max(window.innerHeight, 1);
        const strength = numberAttribute(element, 'parallax', 18);
        element.style.setProperty(
          '--motion-parallax-y',
          `${Math.max(-strength, Math.min(strength, -distance * strength)).toFixed(2)}px`,
        );
      });
    };

    const onScroll = () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollEffects);
    };

    const onReducedMotionChange = () => {
      setMotionMode();
      if (reducedMotion.matches) {
        document
          .querySelectorAll<HTMLElement>(REVEAL_SELECTOR)
          .forEach((element) => element.classList.add('is-visible'));
        document
          .querySelectorAll<HTMLElement>(STAGGER_SELECTOR)
          .forEach((element) => element.classList.add('is-stagger-visible'));
        clearPointerTarget(activeTilt);
        clearPointerTarget(activeMagnetic);
      }
      onScroll();
    };

    setMotionMode();
    scan(document);
    syncPointerListeners();
    updateScrollEffects();

    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) scan(node);
        });
        if (record.target instanceof HTMLElement && record.target.matches(STAGGER_SELECTOR)) {
          observeStagger(record.target);
        }
      });
      onScroll();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    reducedMotion.addEventListener('change', onReducedMotionChange);
    precisePointer.addEventListener('change', syncPointerListeners);

    return () => {
      root.classList.remove('motion-enabled', 'motion-reduced');
      revealObserver?.disconnect();
      staggerObserver?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      reducedMotion.removeEventListener('change', onReducedMotionChange);
      precisePointer.removeEventListener('change', syncPointerListeners);
      if (pointerListening) {
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerout', onPointerOut);
      }
      clearPointerTarget(activeTilt);
      clearPointerTarget(activeMagnetic);
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return null;
}
