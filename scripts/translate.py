#!/usr/bin/env python3
"""Machine-translates the app's texts into a new language, on your own computer, with a free open model.

    python3 -m venv .venv && source .venv/bin/activate
    pip install torch transformers sentencepiece babel
    python scripts/translate.py ko vi id        # Korean, Vietnamese, Indonesian

It reads src/i18n/messages/en.json and writes src/i18n/messages/<language>.json. Texts that already have a translation
are never touched, so corrections made by hand are safe and a second run only fills what is new.
"""
import argparse
import json
import re
from pathlib import Path

from babel import Locale

MESSAGES = Path(__file__).resolve().parent.parent / "src/i18n/messages"
HOLE = re.compile(r"\{(\w+)\}")


class Model:
    """The only part that knows about machine learning. To try another model, change this class and nothing else.

    M2M100 is a transformer that translates directly between 100 languages. The encoder turns the English sentence into
    vectors; the decoder then writes the translation one token (a piece of a word) at a time, each time looking back at those
    vectors. The first token is forced to be the language code, and that is how one model knows which language to write.
    """

    NAME = "facebook/m2m100_418M"  # about 2 GB; "facebook/m2m100_1.2B" is slower and better

    def __init__(self, language: str):
        import torch
        from transformers import M2M100ForConditionalGeneration, M2M100Tokenizer

        self.torch = torch
        self.device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
        self.tokenizer = M2M100Tokenizer.from_pretrained(self.NAME, src_lang="en")
        self.model = M2M100ForConditionalGeneration.from_pretrained(self.NAME).to(self.device).eval()
        self.start = self.tokenizer.get_lang_id(language)

    def translate(self, texts: list[str]) -> list[str]:
        batch = self.tokenizer(texts, return_tensors="pt", padding=True).to(self.device)
        with self.torch.no_grad():
            # Beam search keeps the 5 best unfinished translations at every step instead of only the best one.
            tokens = self.model.generate(**batch, forced_bos_token_id=self.start, num_beams=5, max_length=300)
        return self.tokenizer.batch_decode(tokens, skip_special_tokens=True)


def plural_samples(language: str) -> dict[str, int]:
    """One example number for each plural form of the language. Russian: {'one': 1, 'few': 2, 'many': 5, 'other': 5}."""
    rule = Locale.parse(language).plural_form
    samples: dict[str, int] = {}
    for n in range(1, 201):
        samples.setdefault(rule(n), n)
    samples.setdefault("other", next(reversed(samples.values())))  # "other" must exist; in some languages it is for fractions
    return samples


def protect(text: str) -> tuple[str, dict[str, str]]:
    """Models translate or break {name}. Each hole becomes a made-up name such as X0X, which they copy as it is."""
    marks = {f"X{i}X": "{" + hole + "}" for i, hole in enumerate(dict.fromkeys(HOLE.findall(text)))}
    for mark, hole in marks.items():
        text = text.replace(hole, mark)
    return text.replace("\n", " "), marks


def restore(text: str, marks: dict[str, str]) -> str | None:
    """Puts the holes back. None if the model lost one or wrote one twice: the app then shows this text in English."""
    for mark, hole in marks.items():
        if len(re.findall(re.escape(mark), text, re.IGNORECASE)) != 1:
            return None
        text = re.sub(re.escape(mark), lambda _: hole, text, flags=re.IGNORECASE)
    return text.strip() or None


def jobs_for(english: dict, done: dict, samples: dict[str, int]):
    """Every sentence to translate: (key, plural form or None, sentence, what to put back)."""
    for key, source in english.items():
        if key in done:
            continue
        if isinstance(source, str):
            yield key, None, *protect(source)
        else:
            for form, n in samples.items():
                # The model sees a real number, so it can choose the right ending; the number then becomes {n} again.
                sentence = source["one" if n == 1 else "other"].replace("{n}", str(n))
                yield key, form, sentence, {str(n): "{n}"}


def translate_language(language: str, model, batch_size: int) -> None:
    english = json.loads((MESSAGES / "en.json").read_text("utf-8"))
    path = MESSAGES / f"{language}.json"
    done = json.loads(path.read_text("utf-8")) if path.exists() else {}
    samples = plural_samples(language)
    jobs = list(jobs_for(english, done, samples))
    print(f"{language}: {len(jobs)} sentences to translate")
    if not jobs:
        return

    def save() -> None:
        # A counted text is only usable with all its forms.
        whole = {key: done[key] for key in sorted(done) if not isinstance(done[key], dict) or samples.keys() <= done[key].keys()}
        path.write_text(json.dumps(whole, ensure_ascii=False, indent=2) + "\n", "utf-8")

    skipped: set[str] = set()
    # Sentences of similar length go together: a batch takes as long as its longest sentence.
    jobs.sort(key=lambda job: len(job[2]))
    for i in range(0, len(jobs), batch_size):
        batch = jobs[i : i + batch_size]
        for (key, form, _, marks), output in zip(batch, model.translate([job[2] for job in batch]), strict=True):
            text = restore(output, marks)
            if text is None:
                skipped.add(key)
            elif form is None:
                done[key] = text
            else:
                done.setdefault(key, {})[form] = text
        save()  # after every batch, so you can stop with Ctrl+C and continue later
        print(f"  {min(i + batch_size, len(jobs))}/{len(jobs)}", flush=True)

    for key in sorted(skipped):
        print(f"  left in English, please translate by hand: {key!r}")
    name = Locale.parse(language).get_display_name(language)
    print(f'  wrote {path.name}. For a new language, add this line to LANGUAGES in src/i18n/core.ts:')
    print(f'  {{ code: "{language}", name: "{name}", dates: "{language}" }},')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Machine-translates the app's texts.")
    parser.add_argument("languages", nargs="+", help="language codes, e.g. ko vi id fr de")
    parser.add_argument("--batch", type=int, default=8, help="sentences translated at once (less if memory runs out)")
    args = parser.parse_args()
    for code in args.languages:
        translate_language(code, Model(code), args.batch)
