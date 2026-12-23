"""Word lists, quotes, and text generation helpers for VelociType."""

from __future__ import annotations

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

PUNCTUATION_MARKS: tuple[str, ...] = (",", ".", ";", "!", "?")


def generate_words(
    count: int = 50,
    punctuation: bool = False,
    numbers: bool = False,
) -> list[str]:
    """Generate a randomized list of words with optional punctuation and numbers."""
    words: list[str] = []
    capitalize_next = punctuation

    for index in range(count):
        if numbers and random.random() < 0.14:
            token = str(random.randint(10, 9999))
            capitalize_next = False
        else:
            token = random.choice(COMMON_WORDS)
            if capitalize_next:
                token = token.capitalize()
                capitalize_next = False

            if punctuation and index < count - 1 and random.random() < 0.18:
                mark = random.choice(PUNCTUATION_MARKS)
                token = f"{token}{mark}"
                if mark in (".", "!", "?"):
                    capitalize_next = True

        words.append(token)

    if punctuation and words and words[-1][-1] not in ".!?":
        words[-1] = f"{words[-1]}."

    return words


def get_test_payload(
    mode: Literal["time", "words", "quote"] = "time",
    count: int = 50,
    punctuation: bool = False,
    numbers: bool = False,
) -> dict:
    """Build the response payload for /api/words."""
    if mode == "quote":
        quote = random.choice(QUOTES)
        return {
            "mode": "quote",
            "words": quote["text"].split(),
            "source": quote["source"],
        }

    clamped_count = max(10, min(count, 200))
    return {
        "mode": mode,
        "words": generate_words(
            count=clamped_count,
            punctuation=punctuation,
            numbers=numbers,
        ),
        "source": None,
    }
