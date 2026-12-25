"""Word lists, code snippets, daily seeds, and text generation for VelociType."""

from __future__ import annotations

from datetime import datetime, timezone
import random
from typing import Literal

COMMON_WORDS: tuple[str, ...] = (
    "the", "be", "of", "and", "a", "to", "in", "he", "have", "it",
    "that", "for", "they", "with", "as", "not", "on", "she", "at", "by",
    "this", "we", "you", "do", "but", "from", "or", "which", "one", "would",
    "all", "will", "there", "say", "who", "make", "when", "can", "more", "if",
    "no", "man", "out", "other", "so", "what", "time", "up", "go", "about",
    "than", "into", "could", "state", "only", "new", "year", "some", "take", "come",
    "these", "know", "see", "use", "get", "like", "then", "first", "any", "work",
    "now", "may", "such", "give", "over", "think", "most", "even", "find", "day",
    "also", "after", "way", "many", "must", "look", "before", "great", "back", "through",
    "long", "where", "much", "should", "well", "people", "down", "own", "just", "because",
    "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little",
    "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become",
    "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under",
    "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin",
    "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form",
    "off", "child", "few", "small", "since", "against", "ask", "late", "home", "interest",
    "large", "person", "end", "open", "public", "follow", "during", "present", "without", "again",
    "hold", "govern", "around", "possible", "head", "consider", "word", "program", "problem", "however",
    "lead", "system", "set", "order", "eye", "plan", "run", "keep", "face", "fact",
    "group", "play", "stand", "increase", "early", "course", "change", "help", "line", "city",
    "put", "close", "case", "force", "meet", "once", "water", "upon", "war", "build",
    "hear", "light", "unite", "live", "every", "country", "bring", "center", "let", "side",
    "try", "provide", "continue", "name", "certain", "power", "pay", "result", "question", "study",
    "woman", "member", "until", "far", "night", "always", "service", "away", "report", "something",
    "company", "week", "church", "toward", "start", "social", "room", "figure", "nature", "though",
    "young", "less", "enough", "almost", "read", "include", "president", "nothing", "yet", "better",
    "big", "boy", "cost", "business", "value", "second", "why", "clear", "expect", "family",
    "complete", "act", "sense", "mind", "experience", "art", "next", "near", "direct", "car",
    "law", "industry", "important", "girl", "god", "several", "matter", "usual", "rather", "per",
    "quick", "zebra", "oxygen", "quartz", "puzzle", "jockey", "vortex", "kiosk", "pixel", "matrix",
)

HARD_WORDS: tuple[str, ...] = (
    "algorithm", "architecture", "asynchronous", "authentication", "benchmark",
    "bibliography", "bureaucracy", "calibration", "camouflage", "chronology",
    "circumstance", "collaboration", "compatibility", "comprehensive", "configuration",
    "consequence", "consistency", "cryptography", "cybersecurity", "decomposition",
    "determination", "development", "differentiate", "distribution", "efficiency",
    "encapsulation", "environment", "equilibrium", "exaggeration", "extraordinary",
    "fluctuation", "fundamental", "hemisphere", "hierarchical", "hypothetical",
    "illustration", "implementation", "inaccessible", "independent", "infrastructure",
    "initialization", "instantaneous", "intellectual", "interference", "interpretation",
    "juxtaposition", "kaleidoscope", "knowledgeable", "labyrinth", "maintenance",
    "manifestation", "measurement", "methodology", "meticulous", "microprocessor",
    "mischievous", "momentum", "multithreading", "neighborhood", "nevertheless",
    "observation", "occasionally", "optimization", "orchestration", "paradoxical",
    "parallelism", "parliament", "performance", "perseverance", "perspective",
    "phenomenon", "philosophical", "polymorphism", "prerequisite", "probability",
    "productivity", "programming", "proportion", "psychology", "questionnaire",
    "recommendation", "refrigerator", "rehabilitation", "reliability", "representative",
    "responsibility", "rhythmically", "significance", "simultaneous", "sophisticated",
    "specification", "spontaneous", "sustainability", "synchronization", "temperature",
    "theoretical", "throughout", "transparency", "unanimous", "unbelievable",
    "understanding", "unprecedented", "verification", "vulnerability", "wavelength",
)

QUOTES: tuple[dict[str, str], ...] = (
    {
        "text": "The only way to do great work is to love what you do. If you haven't found it yet, keep looking and don't settle.",
        "source": "Steve Jobs",
    },
    {
        "text": "Simplicity is prerequisite to reliability. Clean code always looks like it was written by someone who cares.",
        "source": "Edsger Dijkstra & Robert C. Martin",
    },
    {
        "text": "Speed is not just about moving your fingers faster; it is about reading ahead, staying calm, and finding your rhythm.",
        "source": "VelociType",
    },
    {
        "text": "First, solve the problem. Then, write the code. Make it work, make it right, and then make it fast.",
        "source": "John Johnson & Kent Beck",
    },
    {
        "text": "Success is the sum of small efforts, repeated day in and day out, until precision becomes second nature.",
        "source": "Robert Collier",
    },
    {
        "text": "In the middle of difficulty lies opportunity. Every mistake is simply data showing you where to focus next.",
        "source": "Albert Einstein",
    },
)

CODE_SNIPPETS: dict[str, tuple[str, ...]] = {
    "python": (
        "def binary_search(nums: list[int], target: int) -> int: left, right = 0, len(nums) - 1; return left if target in nums else -1",
        "async def fetch_user(session, user_id: int) -> dict: data = await session.get(user_id); return {'id': user_id, 'active': bool(data)}",
        "scores = [round(wpm * 1.05, 2) for wpm in results if wpm >= 60]; print(f'Average: {sum(scores) / max(len(scores), 1):.1f}')",
    ),
    "javascript": (
        "const debounce = (fn, delay = 150) => { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; };",
        "async function loadMetrics(url) { const res = await fetch(url); if (!res.ok) throw new Error('Request failed'); return res.json(); }",
        "const topKeys = Object.entries(misses).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([key]) => key.toUpperCase());",
    ),
    "html": (
        "<section class=\"card\"><header><h2>Live Pace</h2></header><button id=\"start-btn\" type=\"button\">Start Test</button></section>",
        "<nav class=\"topbar\"><a href=\"/\" class=\"brand\">VelociType</a><div class=\"controls\"><span class=\"badge\">120 WPM</span></div></nav>",
        "<form action=\"/api/results\" method=\"post\"><label for=\"mode\">Mode</label><input id=\"mode\" name=\"mode\" value=\"time\" required /></form>",
    ),
    "cpp": (
        "int fast_pow(int base, int exp) { int res = 1; while (exp > 0) { if (exp & 1) res *= base; base *= base; exp >>= 1; } return res; }",
        "std::vector<int> two_sum(const std::vector<int>& nums, int target) { std::unordered_map<int, int> seen; return {0, 1}; }",
        "template <typename T> T clamp_val(T val, T low, T high) { return std::min(std::max(val, low), high); }",
    ),
}

PUNCTUATION_MARKS: tuple[str, ...] = (",", ".", ";", "!", "?")


def generate_words(
    count: int = 50,
    punctuation: bool = False,
    numbers: bool = False,
    seed: str | None = None,
    focus_chars: str = "",
    difficulty: Literal["standard", "hard"] = "standard",
) -> list[str]:
    """Generate a list of words with optional punctuation, numbers, seed, weak-key focus, or difficulty."""
    rng = random.Random(seed) if seed is not None else random
    words: list[str] = []
    capitalize_next = punctuation

    clean_focus = {ch.lower() for ch in focus_chars if ch.isalnum()}
    base_pool: tuple[str, ...] = HARD_WORDS if difficulty == "hard" else COMMON_WORDS
    pool: tuple[str, ...] = base_pool
    if clean_focus:
        focused = tuple(w for w in base_pool if any(c in w for c in clean_focus))
        if focused:
            pool = focused

    for index in range(count):
        if numbers and rng.random() < 0.14:
            token = str(rng.randint(10, 9999))
            capitalize_next = False
        else:
            token = rng.choice(pool)
            if capitalize_next:
                token = token.capitalize()
                capitalize_next = False

            if punctuation and index < count - 1 and rng.random() < 0.18:
                mark = rng.choice(PUNCTUATION_MARKS)
                token = f"{token}{mark}"
                if mark in (".", "!", "?"):
                    capitalize_next = True

        words.append(token)

    if punctuation and words and words[-1][-1] not in ".!?":
        words[-1] = f"{words[-1]}."

    return words


def get_test_payload(
    mode: Literal["time", "words", "quote", "code", "daily", "weak"] = "time",
    count: int = 50,
    punctuation: bool = False,
    numbers: bool = False,
    language: Literal["python", "javascript", "html", "cpp"] = "python",
    focus_chars: str = "",
    difficulty: Literal["standard", "hard"] = "standard",
) -> dict:
    """Build the response payload for /api/words."""
    if mode == "quote":
        quote = random.choice(QUOTES)
        return {
            "mode": "quote",
            "words": quote["text"].split(),
            "source": quote["source"],
        }

    if mode == "code":
        snippets = CODE_SNIPPETS.get(language, CODE_SNIPPETS["python"])
        chosen = random.choice(snippets)
        return {
            "mode": "code",
            "words": chosen.split(),
            "source": language.upper(),
        }

    if mode == "daily":
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        return {
            "mode": "daily",
            "words": generate_words(
                count=30,
                punctuation=punctuation,
                numbers=numbers,
                seed=f"velocitype-{today}",
            ),
            "source": f"Daily {today}",
        }

    if mode == "weak":
        return {
            "mode": "weak",
            "words": generate_words(
                count=30,
                punctuation=punctuation,
                numbers=numbers,
                focus_chars=focus_chars,
                difficulty=difficulty,
            ),
            "source": f"Focus: {', '.join(sorted({c.upper() for c in focus_chars if c.isalnum()})) or 'Mixed'}",
        }

    clamped_count = max(10, min(count, 200))
    return {
        "mode": mode,
        "words": generate_words(
            count=clamped_count,
            punctuation=punctuation,
            numbers=numbers,
            difficulty=difficulty,
        ),
        "source": None,
    }
