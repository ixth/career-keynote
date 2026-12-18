#!/usr/bin/env node
// Converts KEYNOTE.md into a Shower (Ribbon theme) presentation.
//
// Usage: node build.mjs [-i input.md] [-o output.html]
//        node build.mjs [input.md] [output.html]
// Defaults: ../KEYNOTE.md -> ./index.html
//
// Markdown conventions:
//   # Title: Subtitle          document title (the part before ":" is replaced by the author name)
//   Name, Role · details       first paragraph after "#": author for the cover and caption
//   Other text after "#"       goes on the cover slide
//   ## Heading / ### Heading   starts a new slide
//   Mon YYYY – Mon YYYY        a lone date-range paragraph right after a heading
//                              becomes the slide's employment period
//   YYYY–YYYY at a list item start becomes <time> elements
//   Inline: **bold**, *em*, `code`, [text](url)

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));

const USAGE = `Usage: node build.mjs [options] [input.md] [output.html]

Options:
  -i, --input <file>   Markdown source (default: ../KEYNOTE.md)
  -o, --output <file>  HTML output (default: ./index.html)
  -h, --help           Show this help`;

let args;
try {
	args = parseArgs({
		options: {
			input: { type: 'string', short: 'i' },
			output: { type: 'string', short: 'o' },
			help: { type: 'boolean', short: 'h' },
		},
		allowPositionals: true,
	});
} catch (err) {
	console.error(`${err.message}\n\n${USAGE}`);
	process.exit(2);
}

const { values, positionals } = args;
if (values.help) {
	console.log(USAGE);
	process.exit(0);
}
if (positionals.length > 2) {
	console.error(`Too many arguments: ${positionals.slice(2).join(' ')}\n\n${USAGE}`);
	process.exit(2);
}

const input = resolve(values.input ?? positionals[0] ?? resolve(here, '../KEYNOTE.md'));
const output = resolve(values.output ?? positionals[1] ?? resolve(here, 'index.html'));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DASH = '\\s*[–—-]\\s*';
const MONTH_DATE = `(${MONTHS.join('|')})\\w*\\s+(\\d{4})`;
const PERIOD_RE = new RegExp(`^${MONTH_DATE}${DASH}${MONTH_DATE}$`);
const YEARS_RE = new RegExp(`^(\\d{4})${DASH}(\\d{4}|present|now)\\s+`, 'i');

const escape = (s) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(text) {
	const codes = [];
	let s = escape(text).replace(/`([^`]+)`/g, (_, c) => `\0${codes.push(c) - 1}\0`);
	s = s
		.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
		.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
		.replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
	return s.replace(/\0(\d+)\0/g, (_, i) => `<code>${codes[i]}</code>`);
}

const slug = (s) =>
	s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

const monthTime = (mon, year) => {
	const m = String(MONTHS.indexOf(mon.slice(0, 3)) + 1).padStart(2, '0');
	return `<time datetime="${year}-${m}">${mon} ${year}</time>`;
};

const yearTime = (y) =>
	/^\d{4}$/.test(y) ? `<time datetime="${y}">${y}</time>` : escape(y);

// --- parse markdown into blocks ---------------------------------------------

function parse(md) {
	const blocks = [];
	let para = null;
	let list = null;
	const flush = () => {
		if (para) blocks.push({ type: 'p', text: para.join(' ') });
		if (list) blocks.push({ type: 'ul', items: list });
		para = list = null;
	};

	for (const raw of md.split(/\r?\n/)) {
		const line = raw.trim();
		let m;
		if (!line) {
			flush();
		} else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
			flush();
			blocks.push({ type: 'h', level: m[1].length, text: m[2] });
		} else if ((m = line.match(/^[-*+]\s+(.*)$/))) {
			if (para) flush();
			(list ??= []).push(m[1]);
		} else if (list && /^\s/.test(raw)) {
			list[list.length - 1] += ' ' + line; // continuation of a list item
		} else {
			if (list) flush();
			(para ??= []).push(line);
		}
	}
	flush();
	return blocks;
}

// --- group blocks into slides ------------------------------------------------

function build(blocks) {
	let title = 'Presentation';
	let name = '';
	let role = '';
	const cover = { id: 'cover', heading: null, blocks: [] };
	const slides = [];
	let current = cover;

	for (const b of blocks) {
		if (b.type === 'h' && b.level === 1) {
			title = b.text;
		} else if (b.type === 'h') {
			current = { id: slug(b.text), heading: b.text, blocks: [] };
			slides.push(current);
		} else if (current === cover && !name && b.type === 'p') {
			const i = b.text.indexOf(',');
			name = i < 0 ? b.text : b.text.slice(0, i).trim();
			role = i < 0 ? '' : b.text.slice(i + 1).trim();
		} else {
			current.blocks.push(b);
		}
	}

	// "Keynote: Recent Experience" -> "Name: Recent Experience"
	const docTitle = name && title.includes(':') ? `${name}:${title.split(':').slice(1).join(':')}` : title;
	cover.heading = name || title;
	cover.subtitle = role;

	// Make ids unique
	const seen = new Map();
	for (const s of slides) {
		const n = seen.get(s.id) ?? 0;
		seen.set(s.id, n + 1);
		if (n) s.id += `-${n + 1}`;
	}

	return { docTitle, name, role, slides: [cover, ...slides] };
}

// --- render ------------------------------------------------------------------

function renderBlock(b) {
	if (b.type === 'p') return `\t\t<p>${inline(b.text)}</p>`;
	const items = b.items.map((item) => {
		const m = item.match(YEARS_RE);
		const body = m
			? `${yearTime(m[1])}–${yearTime(m[2])} ${inline(item.slice(m[0].length))}`
			: inline(item);
		return `\t\t\t<li>${body}</li>`;
	});
	return `\t\t<ul>\n${items.join('\n')}\n\t\t</ul>`;
}

function renderSlide(s) {
	const blocks = [...s.blocks];
	let header;
	const period = blocks[0]?.type === 'p' && blocks[0].text.match(PERIOD_RE);
	const sub = s.subtitle
		? `\t\t\t<p>${inline(s.subtitle)}</p>`
		: period
			? `\t\t\t<p class="employment-period">${monthTime(period[1], period[2])}&nbsp;– ${monthTime(period[3], period[4])}</p>`
			: null;
	if (period) blocks.shift();

	header = sub
		? `\t\t<hgroup>\n\t\t\t<h2>${inline(s.heading)}</h2>\n${sub}\n\t\t</hgroup>`
		: `\t\t<h2>${inline(s.heading)}</h2>`;

	return [
		`\t<section class="slide" id="${escape(s.id)}">`,
		header,
		...blocks.map(renderBlock),
		'\t</section>',
	].join('\n');
}

function render({ docTitle, name, role, slides }) {
	const shortRole = role.split('·')[0].trim();
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<title>${escape(docTitle)}</title>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<link rel="stylesheet" href="node_modules/@shower/ribbon/styles/index.css">
	<style>
		.shower {
			--slide-ratio: calc(16 / 9);
		}
		.slide hgroup {
			margin-bottom: 34px;
		}
		.slide hgroup h2 {
			margin-bottom: 6px;
		}
		.slide hgroup p {
			margin: 0;
			color: var(--color-grey);
			font: 28px/1.2 'PT Sans Narrow', sans-serif;
		}
		#career-at-a-glance li {
			font-size: 20px;
			line-height: 1.6;
		}
	</style>
</head>
<body class="shower list">
	<header class="caption">
		<h1>${inline(name || docTitle)}</h1>
${shortRole ? `\t\t<p>${inline(shortRole)}</p>\n` : ''}\t</header>

${slides.map(renderSlide).join('\n\n')}

	<div class="progress"></div>

	<script src="node_modules/@shower/core/dist/index.js"></script>
</body>
</html>
`;
}

const deck = build(parse(readFileSync(input, 'utf8')));
writeFileSync(output, render(deck));
console.log(`${deck.slides.length} slides: ${input} -> ${output}`);
