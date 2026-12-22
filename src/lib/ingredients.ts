const GLYPHS: Record<string, number> = {
	'¼': 0.25,
	'½': 0.5,
	'¾': 0.75,
	'⅓': 1 / 3,
	'⅔': 2 / 3,
	'⅛': 0.125
};

// "2", "1.5", "1,5", "1/2", "1 1/2", "1½", "½"
const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s?[¼½¾⅓⅔⅛])?|[¼½¾⅓⅔⅛])`;
const QUANTITY = new RegExp(`^(${NUMBER})(?:(\\s?(?:-|–|to)\\s?)(${NUMBER}))?`);

function value(text: string): number {
	const glyph = GLYPHS[text.at(-1)!];
	if (glyph) return glyph + (text.length > 1 ? value(text.slice(0, -1).trim()) : 0);
	return text.split(/\s+/).reduce((sum, part) => {
		// "1,000" is a thousand, "1,5" is one and a half.
		const [top, bottom] = part
			.replace(/,(?=\d{3}$)/, '')
			.replace(',', '.')
			.split('/');
		return sum + (bottom ? Number(top) / Number(bottom) : Number(top));
	}, 0);
}

function format(n: number): string {
	if (n >= 20) return String(Math.round(n));
	const whole = Math.floor(n + 0.02);
	const rest = n - whole;
	if (rest < 0.02) return String(whole);
	const glyph = Object.keys(GLYPHS).find((g) => Math.abs(GLYPHS[g] - rest) < 0.02);
	if (glyph) return `${whole || ''}${glyph}`;
	return String(Math.round(n * 100) / 100);
}

/** Multiplies the quantity at the start of an ingredient line. Other lines are unchanged. */
export function scale(line: string, factor: number): string {
	if (factor === 1) return line;
	return line.replace(QUANTITY, (_, from: string, separator?: string, to?: string) => {
		const first = format(value(from) * factor);
		return to ? `${first}${separator}${format(value(to) * factor)}` : first;
	});
}

// Words that say how much or how it is prepared, not what the ingredient is.
const IGNORE = new Set(
	`g kg mg ml cl dl l oz lb lbs cup cups tsp tbsp teaspoon teaspoons tablespoon tablespoons
	pinch dash handful bunch clove cloves can cans tin tins pack packet slice slices piece pieces
	stick sticks sprig sprigs large medium small fresh dried ground chopped sliced diced minced
	grated melted softened beaten optional taste serve serving and the for with into plus about
	baking extract`.split(/\s+/)
);

const words = (text: string) => text.toLowerCase().match(/\p{L}+/gu) ?? [];
const singular = (word: string) => word.replace(/ies$/, 'y').replace(/(oe|[^s])s$/, (_, a) => (a === 'oe' ? 'o' : a));

/** Indexes of the ingredients that a method step mentions. A best guess from the wording. */
export function ingredientsFor(step: string, ingredients: string[]): number[] {
	const said = new Set(words(step).map(singular));
	return ingredients.flatMap((line, i) => {
		const name = line.replace(/\(.*?\)/g, '').split(/,(?!\d)/)[0];
		const found = words(name).some((w) => w.length > 2 && !IGNORE.has(w) && said.has(singular(w)));
		return found ? [i] : [];
	});
}
