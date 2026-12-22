export function totalTime(recipe: { prepMinutes: number | null; cookMinutes: number | null }) {
	const total = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);
	if (!total) return '';
	const hours = Math.floor(total / 60);
	const mins = total % 60;
	return [hours && `${hours} h`, mins && `${mins} min`].filter(Boolean).join(' ');
}
