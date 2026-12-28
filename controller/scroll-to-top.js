// Back to top: shows after 300px, and the ring around it tells how far down the page you are.
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('scroll-to-top');
    if (!btn) return;

    const root = document.documentElement, calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let queued = false, read = '';

    const update = () => {
        queued = false;
        const y = window.pageYOffset, room = root.scrollHeight - root.clientHeight;
        const now = (room > 0 ? Math.min(1, Math.max(0, y / room)) : 0).toFixed(3);
        if (now !== read) btn.style.setProperty('--read', read = now);
        btn.classList.toggle('visible', y > 300);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    window.addEventListener('load', queue);

    btn.addEventListener('click', () => {
        if (!calm.matches) btn.classList.add('is-launch');
        // "instant", not "auto": the page's CSS asks for smooth scrolling, which "auto" would follow.
        window.scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' });
    });
    btn.addEventListener('animationend', (e) => { if (e.animationName === 'stt-launch') btn.classList.remove('is-launch'); });

    update();
});
