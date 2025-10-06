import re
import unicodedata

VOWELS = "aeiouáéíóúüAEIOUÁÉÍÓÚÜ"
_PATTERN = re.compile(rf"([{VOWELS}])f\1")

def decode_efe(text: str) -> str:
    if not text:
        return text
    s = unicodedata.normalize("NFC", text)
    return _PATTERN.sub(r"\1", s)
