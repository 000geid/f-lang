from app.decoder import decode_efe

def test_basic():
    assert decode_efe("yofo quifieferofo cofomerfe") == "yo quiero comer"

def test_accents_and_umlaut():
    assert decode_efe("¡Hóföla, múfündo!") == "¡Hóla, múndo!"

def test_no_change_on_plain_spanish():
    assert decode_efe("feo") == "feo"

def test_idempotent():
    x = "yofo quifieferofo"
    once = decode_efe(x)
    twice = decode_efe(once)
    assert once == twice
