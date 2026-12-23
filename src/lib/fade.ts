/** Attachment that fades an image in once it loads. Cached images show at once. */
export function fade(img: HTMLImageElement) {
	if (img.complete) return;
	img.style.opacity = '0';
	const show = () => {
		img.style.transition = 'opacity 0.4s, scale 0.3s';
		img.style.opacity = '1';
	};
	img.addEventListener('load', show, { once: true });
	img.addEventListener('error', show, { once: true });
}
