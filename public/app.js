const form = document.getElementById("umlForm");
const submitBtn = document.getElementById("submitBtn");
const accessCodeEl = document.getElementById("access_code");
const descriptionEl = document.getElementById("description");
const umlCodeEl = document.getElementById("umlCode");
const copyBtn = document.getElementById("copyBtn");
const renderBtn = document.getElementById("renderBtn");
const copyStatus = document.getElementById("copyStatus");
const previewImg = document.getElementById("umlPreview");
const previewHint = document.getElementById("previewHint");
const errorBox = document.getElementById("errorBox");

function renderPreview() {
  const umlText = umlCodeEl.value.trim();
  if (!umlText) {
    previewImg.removeAttribute("src");
    previewHint.textContent = "Добавь UML-код для визуализации.";
    previewHint.style.display = "block";
    return;
  }

  const encoded = plantumlEncoder.encode(umlText);
  previewImg.src = `https://www.plantuml.com/plantuml/png/${encoded}`;
  previewHint.style.display = "none";
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

async function generateUml(event) {
  event.preventDefault();
  clearError();
  copyStatus.textContent = "";

  const payload = {
    access_code: accessCodeEl.value.trim(),
    description: descriptionEl.value.trim()
  };

  if (!payload.description) {
    showError("Введите описание диаграммы.");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Генерация...";

  try {
    const response = await fetch("/api/generate-uml", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      showError(data.error || "Не удалось сгенерировать UML.");
      return;
    }

    umlCodeEl.value = data.uml_code || "";
    renderPreview();
  } catch (error) {
    showError(`Ошибка сети: ${error.message}`);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Сгенерировать UML";
  }
}

copyBtn.addEventListener("click", async () => {
  const umlText = umlCodeEl.value;
  if (!umlText.trim()) {
    copyStatus.textContent = "Нет текста для копирования.";
    return;
  }

  try {
    await navigator.clipboard.writeText(umlText);
    copyStatus.textContent = "Код скопирован в буфер обмена.";
  } catch {
    copyStatus.textContent = "Не удалось скопировать код.";
  }
});

renderBtn.addEventListener("click", renderPreview);
form.addEventListener("submit", generateUml);
