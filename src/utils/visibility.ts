// Lightweight IntersectionObserver helper to pause off-screen WebGL/Canvas loops automatically

export function observeVisibility(
  el: Element,
  onChange: (visible: boolean) => void,
  rootMargin = '180px 0px',
): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true);
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (entry) onChange(entry.isIntersecting);
    },
    { rootMargin, threshold: 0 },
  );
  io.observe(el);
  return () => io.disconnect();
}
