function decodeClient(text) {
  if (!text) return text;
  const s = text.normalize("NFC");
  const pattern = /([aeiouáéíóúüAEIOUÁÉÍÓÚÜ])f\1/g;
  return s.replace(pattern, "$1");
}
const $in = document.getElementById("efe");
const $out = document.getElementById("decoded");
const $status = document.getElementById("status");
const $serverToggle = document.getElementById("serverToggle");
const $clear = document.getElementById("clear");
const $copy = document.getElementById("copy");
let inFlight = 0;
let lastValue = "";
async function decode(text) {
  const useServer = $serverToggle.checked;
  if (!useServer) {
    const decoded = decodeClient(text);
    render(decoded, text);
    return;
  }
  const token = ++inFlight;
  try {
    const res = await fetch("/api/decode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    if (token === inFlight) render(data.decoded, text);
  } catch (e) {
    render(decodeClient(text), text);
  }
}
function render(decoded, original) {
  $out.value = decoded;
  const found = /([aeiouáéíóúüAEIOUÁÉÍÓÚÜ])f\1/.test(original);
  $status.textContent = `Detección: ${found ? "idioma efe" : "español"}`;
}
$in.addEventListener("input", (e) => {
  const v = e.target.value;
  if (v === lastValue) return;
  lastValue = v;
  decode(v);
});
$clear.addEventListener("click", () => {
  $in.value = "";
  $out.value = "";
  $status.textContent = "Detección: —";
  $in.focus();
});
$copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($out.value || "");
    $copy.textContent = "Copiado ✓";
    setTimeout(() => ($copy.textContent = "Copiar"), 900);
  } catch {
    $copy.textContent = "Error :(";
    setTimeout(() => ($copy.textContent = "Copiar"), 900);
  }
});
if (!$in.value) {
  $in.value = "yofo quifieferofo cofomerfe";
  decode($in.value);
}

// --- Speech Recognition (Web Speech API) ---
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
let listening = false;
let partialBuffer = ""; // latest interim hypothesis
let finalBuffer = ""; // committed text

const $mic = document.getElementById("mic");
const $speakOut = document.getElementById("speakOut");

function ensureRecognizer() {
  if (!SpeechRecognition) {
    alert(
      "Tu navegador no soporta reconocimiento de voz (Web Speech API). Prueba Chrome/Edge.",
    );
    return null;
  }
  if (rec) return rec;
  rec = new SpeechRecognition();
  rec.lang = "es-ES"; // idioma efe is Spanish-like; adjust if needed
  rec.interimResults = true; // we want realtime partials
  rec.continuous = true; // keep streaming
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    let interim = "";
    let finalText = finalBuffer;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const transcript = res[0].transcript;
      if (res.isFinal) {
        finalText +=
          (finalText && !finalText.endsWith(" ") ? " " : "") +
          transcript.trim();
      } else {
        interim += " " + transcript;
      }
    }

    partialBuffer = interim.trim();
    finalBuffer = finalText;
    const fullInput = (finalBuffer + " " + partialBuffer).trim();

    // Mirror into the textarea so typing and speaking use the same pipeline
    $in.value = fullInput;
    decode(fullInput); // existing decoder

    // Optional: speak decoded interim/final text for that "live dub" feeling
    if ($speakOut.checked) {
      speakPreview($out.value);
    }
  };

  rec.onerror = (e) => {
    console.warn("Speech error:", e.error);
    stopListening();
    $mic.textContent = "🎙️ Empezar";
  };

  rec.onend = () => {
    // Chrome ends occasionally; keep it running if still listening
    if (listening) {
      try {
        rec.start();
      } catch {}
    }
  };

  return rec;
}

function startListening() {
  const r = ensureRecognizer();
  if (!r) return;
  listening = true;
  finalBuffer = $in.value.trim(); // keep any pre-typed text
  partialBuffer = "";
  try {
    r.start();
  } catch {}
  $mic.textContent = "⏹️ Detener";
  $status.textContent = "Detección: escuchando…";
}

function stopListening() {
  listening = false;
  if (rec) {
    try {
      rec.stop();
    } catch {}
  }
  $mic.textContent = "🎙️ Empezar";
}

$mic.addEventListener("click", () => {
  if (!listening) startListening();
  else stopListening();
});

// --- Speech Synthesis (TTS) ---
let speakCooldown = 0;
function speakPreview(text) {
  // Throttle to avoid speaking every keystroke: ~400ms gate
  const now = Date.now();
  if (now - speakCooldown < 400) return;
  speakCooldown = now;

  // Cancel previous utterance for smooth overlap
  window.speechSynthesis.cancel();

  const u = new SpeechSynthesisUtterance(text);
  u.lang = "es-ES";
  u.rate = 1.0; // tweak if you want faster dubbing
  // Choose a Spanish voice if available
  const voices = window.speechSynthesis.getVoices();
  const esVoice = voices.find((v) => v.lang?.toLowerCase().startsWith("es"));
  if (esVoice) u.voice = esVoice;

  // Speak only short chunks to keep up with realtime
  const short = text.split(/\s+/).slice(-10).join(" ");
  u.text = short;
  window.speechSynthesis.speak(u);
}
