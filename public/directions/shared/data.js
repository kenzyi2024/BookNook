(function() {
	Object.entries({
		want_to_read: {
			label: "Want to Read",
			short: "Unread",
			color: "var(--color-status-want)"
		},
		reading: {
			label: "Currently Reading",
			short: "Reading",
			color: "var(--color-status-reading)"
		},
		read: {
			label: "Finished",
			short: "Finished",
			color: "var(--color-status-read)"
		},
		dnf: {
			label: "Did Not Finish",
			short: "DNF",
			color: "var(--color-status-dnf)"
		}
	}).map(([value, meta]) => ({
		value,
		label: meta.label
	}));
	const SPINE_COLORS = [
		"bg-amber-700",
		"bg-red-800",
		"bg-blue-800",
		"bg-emerald-800",
		"bg-purple-900",
		"bg-slate-800",
		"bg-stone-800",
		"bg-teal-700",
		"bg-orange-800"
	];
	// src/lib/readingDates.js
	/**
	* Reading dates (`startedAt` / `finishedAt`) are calendar days, not moments.
	*
	* We send them to the server as 'YYYY-MM-DD' "date keys"; the server stores them
	* as UTC midnight of that day. Older books may hold a full timestamp in
	* `finishedAt` (it used to be set to "now" on finishing) — those are read as the
	* reader's *local* calendar day. Everything that displays or buckets a reading
	* date goes through `toDateKey` / `readingDate` so nothing is off by a day.
	*/
	const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
	const MIDNIGHT_UTC_RE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;
	const pad = (n) => String(n).padStart(2, "0");
	const localKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
	/** True for a real calendar date in 'YYYY-MM-DD' form (rejects 2026-02-30). */
	function isDateKey(value) {
		const m = KEY_RE.exec(value || "");
		if (!m) return false;
		const [y, mo, d] = [
			Number(m[1]),
			Number(m[2]),
			Number(m[3])
		];
		if (y < 1e3) return false;
		const dt = new Date(y, mo - 1, d);
		return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
	}
	/**
	* Normalize any stored reading-date value to a 'YYYY-MM-DD' key, or '' if
	* empty/invalid.
	*/
	function toDateKey(value) {
		if (!value) return "";
		if (typeof value === "string") {
			if (KEY_RE.test(value)) return isDateKey(value) ? value : "";
			const m = MIDNIGHT_UTC_RE.exec(value);
			if (m) return m[1];
		}
		const d = value instanceof Date ? value : new Date(value);
		return Number.isNaN(d.getTime()) ? "" : localKey(d);
	}
	/** Today's date key in the reader's local timezone. */
	const todayKey = (now = /* @__PURE__ */ new Date()) => localKey(now);
	/** A local Date (at noon, clear of DST edges) for a reading-date value, or null. */
	function readingDate(value) {
		const key = toDateKey(value);
		if (!key) return null;
		const [y, m, d] = key.split("-").map(Number);
		return new Date(y, m - 1, d, 12);
	}
	/** When a finished book was finished, or null if the reader didn't say. Never guessed. */
	const finishedOn = (book) => readingDate(book?.finishedAt);
	// src/lib/mockLibrary.js
	const daysAgo = (n) => (/* @__PURE__ */ new Date(Date.now() - n * 864e5)).toISOString();
	const dayKeyAgo = (n) => todayKey(/* @__PURE__ */ new Date(Date.now() - n * 864e5));
	const color = (i) => SPINE_COLORS[i % SPINE_COLORS.length];
	const NOTES = [
		"Gorgeous, immersive prose — I kept re-reading whole paragraphs.",
		"Slow to start but the payoff was worth every page.",
		"A quiet, aching book. Sat with me for days after.",
		"Clever premise, warm heart. Recommended it to everyone.",
		"The world-building is unreal. Already want to reread.",
		"Funny, sharp, and a little devastating."
	];
	const JOURNAL = [
		"Halfway in and completely hooked — the middle section is doing something special.",
		"That twist reframed everything I thought I knew. Had to put the book down for a minute.",
		"The relationship at the center feels so real it hurts.",
		"Loving the atmosphere; every chapter feels like a different painting.",
		"Not sure where this is going but I trust the author completely."
	];
	const QUOTES = [
		{
			page: 42,
			text: "We are all just stories in the end."
		},
		{
			page: 128,
			text: "The measure of intelligence is the ability to change."
		},
		{
			page: 7,
			text: "It is our choices that show what we truly are."
		},
		{
			page: 210,
			text: "What is grief, if not love persevering?"
		},
		{
			page: 63,
			text: "The people we love become woven into who we are."
		}
	];
	const RAW = [
		[
			"The Song of Achilles",
			"Madeline Miller",
			"Historical",
			416,
			"read",
			5
		],
		[
			"Circe",
			"Madeline Miller",
			"Fantasy",
			393,
			"read",
			5
		],
		[
			"Project Hail Mary",
			"Andy Weir",
			"Science Fiction",
			496,
			"read",
			5
		],
		[
			"The Silent Patient",
			"Alex Michaelides",
			"Mystery & Thriller",
			336,
			"read",
			4
		],
		[
			"Educated",
			"Tara Westover",
			"Biography & Memoir",
			334,
			"read",
			5
		],
		[
			"Where the Crawdads Sing",
			"Delia Owens",
			"Fiction",
			384,
			"read",
			4
		],
		[
			"The Midnight Library",
			"Matt Haig",
			"Fiction",
			288,
			"read",
			3
		],
		[
			"Klara and the Sun",
			"Kazuo Ishiguro",
			"Science Fiction",
			320,
			"read",
			4
		],
		[
			"A Little Life",
			"Hanya Yanagihara",
			"Fiction",
			720,
			"read",
			5
		],
		[
			"Normal People",
			"Sally Rooney",
			"Fiction",
			273,
			"read",
			4
		],
		[
			"The Name of the Wind",
			"Patrick Rothfuss",
			"Fantasy",
			662,
			"read",
			5
		],
		[
			"Atomic Habits",
			"James Clear",
			"Self-Help",
			320,
			"read",
			4
		],
		[
			"Lessons in Chemistry",
			"Bonnie Garmus",
			"Fiction",
			400,
			"read",
			4
		],
		[
			"The Kite Runner",
			"Khaled Hosseini",
			"Fiction",
			371,
			"read",
			5
		],
		[
			"Beloved",
			"Toni Morrison",
			"Fiction",
			324,
			"read",
			4
		],
		[
			"The Handmaid’s Tale",
			"Margaret Atwood",
			"Science Fiction",
			311,
			"read",
			5
		],
		[
			"The Seven Husbands of Evelyn Hugo",
			"Taylor Jenkins Reid",
			"Fiction",
			400,
			"read",
			5
		],
		[
			"Mexican Gothic",
			"Silvia Moreno-Garcia",
			"Horror",
			301,
			"read",
			4
		],
		[
			"A Gentleman in Moscow",
			"Amor Towles",
			"Historical",
			462,
			"read",
			5
		],
		[
			"Dune",
			"Frank Herbert",
			"Science Fiction",
			412,
			"reading",
			0
		],
		[
			"Tomorrow, and Tomorrow, and Tomorrow",
			"Gabrielle Zevin",
			"Fiction",
			401,
			"reading",
			0
		],
		[
			"Babel",
			"R. F. Kuang",
			"Fantasy",
			545,
			"want_to_read",
			0
		],
		[
			"The Priory of the Orange Tree",
			"Samantha Shannon",
			"Fantasy",
			848,
			"want_to_read",
			0
		],
		[
			"Sapiens",
			"Yuval Noah Harari",
			"History",
			443,
			"want_to_read",
			0
		],
		[
			"Crying in H Mart",
			"Michelle Zauner",
			"Biography & Memoir",
			256,
			"want_to_read",
			0
		],
		[
			"Piranesi",
			"Susanna Clarke",
			"Fantasy",
			245,
			"dnf",
			2
		]
	];
	new Set(RAW.map(([t, a]) => `${t}|${a}`.toLowerCase()));
	const GENRE_MOODS = {
		Fantasy: ["Adventurous", "Whimsical"],
		"Science Fiction": ["Reflective", "Tense"],
		Historical: ["Emotional", "Reflective"],
		Fiction: ["Emotional", "Reflective"],
		"Mystery & Thriller": ["Tense", "Mysterious"],
		Horror: ["Dark", "Tense"],
		"Biography & Memoir": ["Emotional", "Inspiring"],
		"Self-Help": ["Inspiring", "Hopeful"],
		History: ["Reflective"]
	};
	const moodsFor = (genre, i) => {
		const base = GENRE_MOODS[genre] || ["Reflective"];
		return i % 3 === 0 ? base.slice(0, 1) : base;
	};
	function sessionsFor(i, status) {
		if (status !== "read" && status !== "reading") return [];
		const out = [];
		if (i < 6) out.push({
			date: daysAgo(i),
			pagesRead: 28 + i * 6,
			percent: 0,
			minutes: 35 + i * 5,
			format: "page",
			endPage: 0
		});
		const count = status === "reading" ? 6 : 5 + i % 3;
		for (let k = 0; k < count; k++) {
			const day = (i * 13 + k * 41 + 6) % 330;
			out.push({
				date: daysAgo(day),
				pagesRead: 25 + (i + k) % 8 * 15,
				percent: 0,
				minutes: 25 + (i + k) % 5 * 18,
				format: "page",
				endPage: 0
			});
		}
		return out;
	}
	/** Fresh sample-book objects (no _id — the caller creates them). */
	function buildMockBooks() {
		let readCount = 0;
		return RAW.map(([title, author, genre, totalPages, status, rating], i) => {
			const book = {
				title,
				author,
				genre,
				moods: moodsFor(genre, i),
				totalPages,
				status,
				demo: true,
				coverColor: color(i),
				currentPage: status === "read" ? totalPages : status === "reading" ? Math.round(totalPages * (.3 + i % 5 * .1)) : status === "dnf" ? Math.round(totalPages * .35) : 0,
				sessions: sessionsFor(i, status)
			};
			if (status === "read") {
				if (rating) book.rating = rating;
				book.finishedAt = dayKeyAgo(10 + readCount * 16);
				book.startedAt = dayKeyAgo(10 + readCount * 16 + 9 + i % 4 * 5);
				readCount += 1;
			}
			if (status === "reading") book.startedAt = dayKeyAgo(6 + i % 5 * 3);
			if (status === "read" || status === "reading") {
				book.notes = NOTES[i % NOTES.length];
				book.journalEntries = [{
					date: daysAgo(i + 4),
					text: JOURNAL[i % JOURNAL.length]
				}, {
					date: daysAgo(i + 22),
					text: JOURNAL[(i + 1) % JOURNAL.length]
				}];
				book.quotes = [QUOTES[i % QUOTES.length], QUOTES[(i + 2) % QUOTES.length]];
			}
			return book;
		});
	}
	// src/lib/genres.js
	const RULES = [
		[/graphic novel|comic|manga/, "Comics & Graphic Novels"],
		[/young adult|\bya\b/, "Young Adult"],
		[/juvenile|children|picture book/, "Children's"],
		[/science fiction|sci-?fi|dystopia|space opera/, "Science Fiction"],
		[/fantasy|mytholog|fairy tale|magic/, "Fantasy"],
		[/mystery|thriller|detective|crime|suspense|noir/, "Mystery & Thriller"],
		[/romance|romantic/, "Romance"],
		[/horror|ghost|vampire|gothic/, "Horror"],
		[/biograph|memoir|autobiograph/, "Biography & Memoir"],
		[/self-?help|personal development|self-?improvement|productivity/, "Self-Help"],
		[/business|econom|management|finance|marketing/, "Business"],
		[/religio|spiritual|christian|islam|buddh|theolog/, "Religion & Spirituality"],
		[/philosoph/, "Philosophy"],
		[/poetry|poems/, "Poetry"],
		[/cook|food|recipe|culinary/, "Cooking"],
		[/historical fiction/, "Historical"],
		[/history|historical/, "History"],
		[/science|physics|biology|technolog|mathematic|nature/, "Science"],
		[/non-?fiction/, "Nonfiction"],
		[/fiction|literary|novel/, "Fiction"]
	];
	/** Map any raw genre/category string to a canonical genre. */
	function normalizeGenre(raw) {
		if (!raw || typeof raw !== "string") return "Unknown";
		const s = raw.toLowerCase();
		for (const [re, label] of RULES) if (re.test(s)) return label;
		return "Other";
	}
	// src/lib/stats.js
	/** Reading statistics. Pure: every group keeps its books, so a chart can show them. */
	const DAY = 864e5;
	const count = (list) => list.length;
	/** Years with finished books, newest first, always including this year. */
	function finishedYears(books, now = /* @__PURE__ */ new Date()) {
		const years = /* @__PURE__ */ new Set([now.getFullYear()]);
		books.forEach((b) => {
			if (b.status === "read" && finishedOn(b)) years.add(finishedOn(b).getFullYear());
		});
		return [...years].sort((a, b) => b - a);
	}
	/** Days with a reading session: 'YYYY-MM-DD' (local) → { pages, minutes, titles }. */
	function readingDaysMap(books) {
		const days = /* @__PURE__ */ new Map();
		books.forEach((b) => (b.sessions || []).forEach((s) => {
			const when = new Date(s.date);
			if (Number.isNaN(when.getTime())) return;
			const key = todayKey(when);
			const day = days.get(key) || {
				pages: 0,
				minutes: 0,
				titles: /* @__PURE__ */ new Set()
			};
			day.pages += s.pagesRead || 0;
			day.minutes += s.minutes || 0;
			day.titles.add(b.title);
			days.set(key, day);
		}));
		return days;
	}
	/** Current streak (today, or still alive from yesterday) and the longest ever. */
	function streaks(days, now = /* @__PURE__ */ new Date()) {
		const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
		const back = (d, n) => {
			const x = noon(d);
			x.setDate(x.getDate() - n);
			return x;
		};
		let i = days.has(todayKey(now)) ? 0 : 1;
		let current = 0;
		while (days.has(todayKey(back(now, i)))) {
			current += 1;
			i += 1;
		}
		let longest = 0;
		let run = 0;
		let prev = null;
		[...days.keys()].sort().forEach((k) => {
			const [y, m, d] = k.split("-").map(Number);
			const t = Date.UTC(y, m - 1, d);
			run = prev !== null && t - prev === DAY ? run + 1 : 1;
			longest = Math.max(longest, run);
			prev = t;
		});
		return {
			current,
			longest
		};
	}
	const groupBy = (books, keyOf) => {
		const groups = /* @__PURE__ */ new Map();
		books.forEach((b) => {
			const k = keyOf(b);
			if (k) groups.set(k, [...groups.get(k) || [], b]);
		});
		return [...groups].map(([label, list]) => ({
			label,
			books: list
		}));
	};
	const biggestFirst = (groups) => groups.sort((a, b) => count(b.books) - count(a.books) || a.label.localeCompare(b.label));
	/** Stats for one year, or for everything when `year` is 'all'. */
	function readingStats(books, year, now = /* @__PURE__ */ new Date()) {
		const inRange = (d) => d && (year === "all" || d.getFullYear() === year);
		const finished = books.filter((b) => b.status === "read" && (year === "all" || inRange(finishedOn(b)))).sort((a, b) => (finishedOn(b) || 0) - (finishedOn(a) || 0));
		let timeline;
		if (year === "all") {
			const years = finishedYears(books, now);
			timeline = [];
			for (let y = years.at(-1); y <= years[0]; y++) timeline.push({
				key: String(y),
				label: String(y),
				full: String(y),
				books: finished.filter((b) => finishedOn(b)?.getFullYear() === y)
			});
		} else timeline = Array.from({ length: 12 }, (_, m) => {
			const first = new Date(year, m, 1);
			return {
				key: `${year}-${m}`,
				label: first.toLocaleDateString(void 0, { month: "narrow" }),
				full: first.toLocaleDateString(void 0, {
					month: "long",
					year: "numeric"
				}),
				books: finished.filter((b) => finishedOn(b).getMonth() === m)
			};
		});
		const genres = biggestFirst(groupBy(finished, (b) => normalizeGenre(b.genre)));
		if (genres.length > 7) genres.push({
			label: "Everything else",
			books: genres.splice(6).flatMap((g) => g.books)
		});
		const rated = finished.filter((b) => b.rating > 0);
		const minutes = books.reduce((sum, b) => sum + (b.sessions || []).reduce((s, x) => s + (inRange(new Date(x.date)) ? x.minutes || 0 : 0), 0), 0);
		return {
			finished,
			undated: finished.filter((b) => !finishedOn(b)).length,
			pages: finished.reduce((s, b) => s + (b.totalPages || 0), 0),
			hours: Math.round(minutes / 60),
			averageRating: rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : null,
			timeline,
			genres,
			ratings: [
				5,
				4,
				3,
				2,
				1
			].map((n) => ({
				label: `${n} star${n === 1 ? "" : "s"}`,
				books: rated.filter((b) => Math.max(1, Math.floor(b.rating)) === n)
			})),
			authors: biggestFirst(groupBy(finished, (b) => (b.author || "").split(",")[0].trim())).filter((a) => count(a.books) > 1).slice(0, 6)
		};
	}
	/** The last seven days, oldest first, for the week strip. */
	function lastWeek(days, now = /* @__PURE__ */ new Date()) {
		return Array.from({ length: 7 }, (_, i) => {
			const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i), 12);
			return {
				key: todayKey(d),
				date: d,
				today: i === 6,
				...days.get(todayKey(d)) || {
					pages: 0,
					minutes: 0,
					titles: /* @__PURE__ */ new Set()
				}
			};
		});
	}
	// src/lib/format.js
	const timeOfDay = (hour) => hour < 5 || hour >= 21 ? "night" : hour < 11 ? "morning" : hour < 17 ? "day" : "evening";
	// src/lib/companion.js
	/** Openers that fit where the reader is. */
	function starters(books, book) {
		if (book?.status === "read") return [
			"What might I have missed?",
			"Let’s talk about the ending",
			"What should I read after this?"
		];
		if (book?.currentPage > 0) return [
			`Catch me up to page ${book.currentPage}`,
			"Who’s who so far?",
			"What should I look out for?"
		];
		if (book) return ["Is this a good one for right now?", "What should I know before I start?"];
		const out = [];
		if (books.some((b) => b.status === "want_to_read")) out.push("What should I read next from my shelf?");
		if (books.filter((b) => b.rating >= 4).length >= 2) out.push("What do my favorites have in common?");
		if (books.some((b) => b.status === "dnf")) out.push("Is anything I set aside worth another try?");
		out.push("Help me get out of a reading slump");
		return out;
	}
	// ../../../private/tmp/claude-501/s/463311685576/scratchpad/entry.js
	const now = /* @__PURE__ */ new Date();
	const books = buildMockBooks().map((b, i) => ({
		...b,
		id: i
	}));
	const by = (s) => books.filter((b) => b.status === s);
	const days = readingDaysMap(books);
	const diary = books.flatMap((book) => (book.journalEntries || []).map((e) => ({
		book,
		text: e.text,
		date: new Date(e.date)
	}))).sort((a, b) => b.date - a.date);
	const quotes = books.flatMap((book) => (book.quotes || []).map((q) => ({
		...q,
		book
	})));
	const time = timeOfDay(now.getHours());
	window.NOOK = {
		now,
		time,
		books,
		diary,
		quotes,
		days,
		starters,
		hello: {
			morning: "Good morning",
			day: "Good afternoon",
			evening: "Good evening",
			night: "Still up"
		}[time],
		quote: quotes[Math.floor(now.getTime() / 864e5) % quotes.length],
		reading: by("reading"),
		finished: readingStats(books, now.getFullYear(), now).finished,
		want: by("want_to_read"),
		aside: by("dnf"),
		stats: readingStats(books, now.getFullYear(), now),
		week: lastWeek(days, now),
		streak: streaks(days, now).current
	};
})();
