// Original system configuration
const orderedKeys = [
  "Subject",
  "Body Type",
  "Hair Style",
  "Hair Color",
  "Hair Accessories",
  "Clothing",
  "Common Accessories",
  "Mood",
  "Environment",
  "Lighting",
  "Style",
  "Camera",
];

// Original system variables
let data = {};
let categoryRefiners = {};
let matrix = {};
let boosterSlots = {};

// NEW: Template system variables
let templateComponents = {};
let templateDefinitions = {};
let templateSystemActive = false;

// Enhanced data loading with template system
async function loadAllData() {
  const files = [
    { name: "data.json", variable: "data" },
    { name: "categoryRefiners.json", variable: "categoryRefiners" },
    { name: "matrix.json", variable: "matrix" },
    { name: "boosterSlots.json", variable: "boosterSlots" },
    { name: "template_components.json", variable: "templateComponents" },
    { name: "template_definitions.json", variable: "templateDefinitions" },
  ];

  const results = await Promise.allSettled(
    files.map(async (file) => {
      try {
        const response = await fetch(file.name);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const json = await response.json();
        return { file: file.name, variable: file.variable, data: json };
      } catch (error) {
        throw new Error(`${file.name}: ${error.message}`);
      }
    })
  );

  const failed = results.filter((result) => result.status === "rejected");
  if (failed.length > 0) {
    const errorMessages = failed.map((result) => result.reason.message).join("\n");
    throw new Error(`Failed to load files:\n${errorMessages}`);
  }

  results.forEach((result) => {
    const { variable, data: jsonData } = result.value;
    switch (variable) {
      case "data": data = jsonData; break;
      case "categoryRefiners": categoryRefiners = jsonData; break;
      case "matrix": matrix = jsonData; break;
      case "boosterSlots": boosterSlots = jsonData; break;
      case "templateComponents": 
        templateComponents = jsonData; 
        templateSystemActive = true;
        break;
      case "templateDefinitions": templateDefinitions = jsonData; break;
    }
  });

  // Show template system status
  if (templateSystemActive) {
    document.getElementById("templateStatus").style.display = "block";
  }
}

function showError(message) {
  const errorDiv = document.getElementById("errorMessage");
  errorDiv.style.whiteSpace = "pre-line";
  errorDiv.textContent = message;
  errorDiv.style.display = "block";
  document.getElementById("loadingMessage").style.display = "none";
}

function hideLoadingAndShowUI() {
  document.getElementById("loadingMessage").style.display = "none";
  document.getElementById("errorMessage").style.display = "none";
  
  const sections = ['controlsSection', 'masterSection', 'outputSection'];
  sections.forEach((id, index) => {
    setTimeout(() => {
      document.getElementById(id).style.display = "block";
    }, index * 150);
  });
}

function initControls() {
  const controlsDiv = document.getElementById("controls");
  controlsDiv.innerHTML = "";

  orderedKeys.forEach((key) => {
    const idKey = key.replace(/\s/g, "") + "Select";
    const group = document.createElement("div");
    group.className = "control-group";
    group.innerHTML = `
      <label for="${idKey}">${key}</label>
      <select id="${idKey}"></select>
    `;
    controlsDiv.appendChild(group);

    const sel = group.querySelector("select");
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = `— select ${key} —`;
    placeholder.disabled = true;
    placeholder.selected = true;
    sel.appendChild(placeholder);

    if (data[key]) {
      if (typeof data[key] === "object" && !Array.isArray(data[key])) {
        Object.keys(data[key]).forEach((label) => {
          const optgroup = document.createElement("optgroup");
          optgroup.label = label;
          if (Array.isArray(data[key][label])) {
            data[key][label].forEach((opt) => {
              const o = document.createElement("option");
              o.value = opt;
              o.textContent = opt;
              optgroup.appendChild(o);
            });
          }
          sel.appendChild(optgroup);
        });
      } else if (Array.isArray(data[key])) {
        data[key].forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          sel.appendChild(o);
        });
      }
    }

    sel.addEventListener("change", updatePrompt);
  });

  updatePrompt();
}

function updatePrompt() {
  const parts = orderedKeys
    .map((key) => {
      const sel = document.getElementById(key.replace(/\s/g, "") + "Select");
      return sel ? sel.value : "";
    })
    .filter((val) => val && !/^-.+-$/.test(val));
  document.getElementById("promptBox").value = parts.join(", ");
}

// NEW TEMPLATE SYSTEM FUNCTIONS

function getRandomItem(array) {
  if (!array || array.length === 0) return "";
  return array[Math.floor(Math.random() * array.length)];
}

function getAllColors() {
  if (!templateComponents.colors) return [];
  return Object.values(templateComponents.colors).flat();
}

function getAllGarments() {
  if (!templateComponents.garments) return [];
  return Object.values(templateComponents.garments).flat();
}

function getRandomDetail(category = null) {
  if (!templateComponents.details) return "";
  
  if (category && templateComponents.details[category]) {
    return getRandomItem(templateComponents.details[category]);
  }
  
  const allDetails = Object.values(templateComponents.details).flat();
  return getRandomItem(allDetails);
}

function getStyleAppropriateTemplate(selectedStyle) {
  if (!templateDefinitions.template_selection) {
    return "A1"; // fallback
  }
  
  const styleMapping = templateDefinitions.template_selection.by_style;
  let availableTemplates = styleMapping["Modern Realistic"]; // default
  
  if (selectedStyle) {
    Object.keys(styleMapping).forEach(styleKey => {
      if (selectedStyle.toLowerCase().includes(styleKey.toLowerCase())) {
        availableTemplates = styleMapping[styleKey];
      }
    });
  }
  
  return getRandomItem(availableTemplates) || "A1";
}

function findTemplate(templateId) {
  if (!templateDefinitions.templates) return null;
  
  const templates = templateDefinitions.templates;
  for (const family of Object.values(templates)) {
    if (family[templateId]) {
      return family[templateId];
    }
  }
  return null;
}

function generateTemplateClothing(styleContext = null) {
  if (!templateSystemActive) {
    return generateFallbackClothing();
  }

  const templateId = getStyleAppropriateTemplate(styleContext);
  const templateObj = findTemplate(templateId);
  
  if (!templateObj) {
    console.warn(`Template ${templateId} not found, using fallback`);
    return generateFallbackClothing();
  }
  
  let pattern = templateObj.pattern;
  
  // Replace placeholders with random components
  pattern = pattern.replace(/\[COLOR\]/g, () => getRandomItem(getAllColors()));
  pattern = pattern.replace(/\[COLOR2\]/g, () => getRandomItem(getAllColors()));
  pattern = pattern.replace(/\[MATERIAL\]/g, () => getRandomItem(templateComponents.materials || []));
  pattern = pattern.replace(/\[MATERIAL2\]/g, () => getRandomItem(templateComponents.materials || []));
  pattern = pattern.replace(/\[GARMENT\]/g, () => getRandomItem(getAllGarments()));
  pattern = pattern.replace(/\[GARMENT2\]/g, () => getRandomItem(getAllGarments()));
  pattern = pattern.replace(/\[STYLE\]/g, () => getRandomItem(templateComponents.styles || []));
  pattern = pattern.replace(/\[DETAIL\]/g, () => getRandomDetail());
  pattern = pattern.replace(/\[DETAIL2\]/g, () => getRandomDetail());
  pattern = pattern.replace(/\[CONSTRUCTION\]/g, () => getRandomDetail('construction'));
  pattern = pattern.replace(/\[NECKLINE\]/g, () => getRandomDetail('necklines'));
  pattern = pattern.replace(/\[EMBELLISHMENT\]/g, () => getRandomDetail('embellishments'));
  
  return pattern;
}

function generateFallbackClothing() {
  if (data.Clothing && typeof data.Clothing === "object") {
    const subcategories = Object.values(data.Clothing).flat();
    return getRandomItem(subcategories);
  }
  return "wearing a stylish outfit";
}

function generateFullTemplatePrompt() {
  if (!templateSystemActive) {
    return "Template system not available";
  }

  const styleSelect = document.getElementById("StyleSelect");
  const currentStyle = styleSelect ? styleSelect.value : null;
  
  // Generate template clothing
  const clothing = generateTemplateClothing(currentStyle);
  
  // Get other random elements from existing system
  const subject = getRandomItem(data.Subject || ["an adult woman"]);
  const bodyType = getRandomItem(data["Body Type"] || [""]);
  const hairStyle = getRandomItem(Object.values(data["Hair Style"] || {}).flat());
  const hairColor = getRandomItem(Object.values(data["Hair Color"] || {}).flat());
  const mood = getRandomItem(data.Mood || [""]);
  const environment = getRandomItem(Object.values(data.Environment || {}).flat());
  const lighting = getRandomItem(data.Lighting || [""]);
  const camera = getRandomItem(Object.values(data.Camera || {}).flat());
  
  // Combine into full prompt
  const parts = [
    subject,
    bodyType,
    hairColor,
    hairStyle,
    clothing,
    mood,
    environment,
    lighting,
    currentStyle,
    camera
  ].filter(part => part && part.trim() !== "");
  
  return parts.join(", ");
}

// Enhanced randomizePrompt with template integration
function randomizePrompt() {
  orderedKeys.forEach((key) => {
    const select = document.getElementById(key.replace(/\s/g, "") + "Select");
    if (!select) return;

    // Special handling for Clothing category with template system
    if (key === "Clothing" && templateSystemActive) {
      const styleSelect = document.getElementById("StyleSelect");
      const currentStyle = styleSelect ? styleSelect.value : null;
      
      const templateClothing = generateTemplateClothing(currentStyle);
      
      // Add the generated clothing as a temporary option if it doesn't exist
      const existingOption = Array.from(select.options).find(opt => opt.value === templateClothing);
      if (!existingOption && templateClothing) {
        const newOption = document.createElement("option");
        newOption.value = templateClothing;
        newOption.textContent = templateClothing;
        newOption.setAttribute("data-template-generated", "true");
        select.appendChild(newOption);
      }
      
      select.value = templateClothing;
      return;
    }

    // Handle accessories with probability
    if (key === "Hair Accessories" || key === "Common Accessories") {
      const milliseconds = new Date().getMilliseconds();
      if (key === "Hair Accessories" && milliseconds % 3 === 0) {
        select.value = "";
        return;
      } else if (key === "Common Accessories" && milliseconds % 5 === 0) {
        select.value = "";
        return;
      }
    }

    // Standard randomization for other categories
    const options = Array.from(select.options).filter((o) => !o.disabled && o.value);
    if (options.length > 0) {
      const randomOption = options[Math.floor(Math.random() * options.length)];
      select.value = randomOption.value;
    }
  });
  updatePrompt();
}

function copyToClipboard(text, indicatorId = "copyStatus") {
  return navigator.clipboard.writeText(text)
    .then(() => {
      const indicator = document.getElementById(indicatorId);
      indicator.style.display = indicatorId === "masterCopyIndicator" ? "block" : "inline-flex";
      setTimeout(() => {
        indicator.style.display = "none";
      }, 2000);
    })
    .catch((err) => {
      console.error("Failed to copy text: ", err);
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      const indicator = document.getElementById(indicatorId);
      indicator.style.display = indicatorId === "masterCopyIndicator" ? "block" : "inline-flex";
      setTimeout(() => {
        indicator.style.display = "none";
      }, 2000);
    });
}

function getCategoryRefiner(category, value) {
  if (categoryRefiners[category] && categoryRefiners[category][value]) {
    const list = categoryRefiners[category][value];
    return list[Math.floor(Math.random() * list.length)];
  }
  return "";
}

function getStyleMoodLighting(promptText) {
  if (!matrix || Object.keys(matrix).length === 0) {
    return { mood: "", lighting: "" };
  }

  const lowerPrompt = promptText.toLowerCase();
  const key = Object.keys(matrix).find((styleKey) =>
    lowerPrompt.includes(styleKey.toLowerCase())
  );

  if (!key || !matrix[key]) return { mood: "", lighting: "" };

  const { moods = [], lighting = [] } = matrix[key];
  return {
    mood: moods.length > 0 ? moods[Math.floor(Math.random() * moods.length)] : "",
    lighting: lighting.length > 0 ? lighting[Math.floor(Math.random() * lighting.length)] : "",
  };
}

function cleanPhrasing(rawPrompt) {
  let result = rawPrompt;
  result = result.replace(/\bwith ([^,]+), with ([^,]+)/gi, "with $1 and $2");
  result = result.replace(/\bwearing ([^,]+), wearing ([^,]+)/gi, "wearing $1 and $2");
  result = result.replace(/,\s*$/, "");
  result = result.charAt(0).toUpperCase() + result.slice(1);
  if (!result.endsWith(".")) result += ".";
  return result;
}

function fixArticles(text) {
  return text.replace(/\b(A|An)\s+(a|an)\s+/gi, (match, first, second) => {
    const nextWord = text.substring(match.length).split(/\s+/)[0];
    const vowelStart = /^[aeiouAEIOU]/.test(nextWord);
    return vowelStart ? "An " : "A ";
  });
}

function buildPromptFromTemplate() {
  const getVal = (label) => {
    const select = document.getElementById(label.replace(/\s/g, "") + "Select");
    return select?.value || "";
  };

  const subject = getVal("Subject");
  const hair = getVal("Hair Style");
  const hairColor = getVal("Hair Color");
  const body = getVal("Body Type");
  const clothing = getVal("Clothing");
  const accessories = getVal("Common Accessories");
  const hairAccessories = getVal("Hair Accessories");
  const environment = getVal("Environment");
  const style = getVal("Style");
  const mood = getVal("Mood");
  const lighting = getVal("Lighting");
  const camera = getVal("Camera");

  const hairRefiner = getCategoryRefiner("Hair Style", hair);
  const clothingRefiner = getCategoryRefiner("Clothing", clothing);
  const accessoryRefiner = getCategoryRefiner("Common Accessories", accessories);
  const hairAccessoryRefiner = getCategoryRefiner("Hair Accessories", hairAccessories);
  const bodyRefiner = getCategoryRefiner("Body Type", body);
  const moodRefiner = getCategoryRefiner("Mood", mood);

  const matrixResult = getStyleMoodLighting(style || "");
  const finalMood = mood || matrixResult.mood;
  const finalLighting = lighting || matrixResult.lighting;

  const appearance = [hairColor, hair, hairRefiner, body, bodyRefiner, clothing, clothingRefiner]
    .filter(Boolean).join(", ");
  const adornment = [hairAccessories, hairAccessoryRefiner, accessories, accessoryRefiner]
    .filter(Boolean).join(", ");
  const scene = environment ? `standing in ${environment}` : "";
  const styleMoodLight = [style, finalMood, moodRefiner, finalLighting]
    .filter(Boolean).join(", ");

  const cleanSubject = subject ? subject.replace(/^(a|an)\s+/i, "") : "woman";
  const firstWord = cleanSubject.split(/\s+/)[0];
  const vowelStart = /^[aeiouAEIOU]/.test(firstWord);
  const article = vowelStart ? "An" : "A";

  const structuredParts = [
    `${article} ${cleanSubject}`,
    appearance ? `${appearance}` : "",
    adornment ? `adorned with ${adornment}` : "",
    scene,
    styleMoodLight ? `in a ${styleMoodLight}` : "",
    camera,
  ].filter(Boolean);

  const rawPrompt = structuredParts.join(", ").replace(/\s+,/g, ",").trim();
  const cleanedPrompt = fixArticles(rawPrompt);
  return cleanPhrasing(cleanedPrompt);
}

function refinePrompt() {
  const box = document.getElementById("promptBox");
  box.value = buildPromptFromTemplate();
  return box.value;
}

function applyStyleMoodMatrix() {
  const box = document.getElementById("promptBox");
  const current = box.value;

  if (!matrix || Object.keys(matrix).length === 0) return;

  const lowerPrompt = current.toLowerCase();
  const styleKey = Object.keys(matrix).find((k) =>
    lowerPrompt.includes(k.toLowerCase())
  );

  if (styleKey && matrix[styleKey]) {
    const { moods = [], lighting = [] } = matrix[styleKey];

    const hasMood = moods.some((m) => current.includes(m));
    if (!hasMood && moods.length > 0) {
      const randomMood = moods[Math.floor(Math.random() * moods.length)];
      box.value += `, ${randomMood}`;
    }

    const hasLighting = lighting.some((l) => current.includes(l));
    if (!hasLighting && lighting.length > 0) {
      const randomLighting = lighting[Math.floor(Math.random() * lighting.length)];
      box.value += `, ${randomLighting}`;
    }
  }
}

function expandDetails() {
  const box = document.getElementById("promptBox");
  const environmentDetails = [
    "with soft atmospheric depth",
    "surrounded by ambient environmental details",
    "with natural lighting effects",
  ];
  const detail = environmentDetails[Math.floor(Math.random() * environmentDetails.length)];
  if (!box.value.toLowerCase().includes(detail.toLowerCase())) {
    box.value += `, ${detail}`;
  }
}

function applyVisualBooster() {
  const box = document.getElementById("promptBox");
  const current = box.value.toLowerCase();
  let added = [];

  if (boosterSlots && Object.keys(boosterSlots).length > 0) {
    Object.entries(boosterSlots).forEach(([slot, options]) => {
      if (!Array.isArray(options)) return;

      const already = options.some((opt) => current.includes(opt.toLowerCase()));
      if (already) return;

      const available = options.filter((opt) => !current.includes(opt.toLowerCase()));
      if (available.length > 0) {
        const pick = available[Math.floor(Math.random() * available.length)];
        added.push(pick);
      }
    });
  }

  if (added.length > 0) {
    box.value += `, ${added.slice(0, 1).join(", ")}`;
  }
}

function setupEventListeners() {
  document.getElementById("copyBtn").addEventListener("click", () => {
    copyToClipboard(document.getElementById("promptBox").value);
  });

  document.getElementById("randomBtn").addEventListener("click", randomizePrompt);
  document.getElementById("refineBtn").addEventListener("click", refinePrompt);
  document.getElementById("styleMoodBtn").addEventListener("click", applyStyleMoodMatrix);
  document.getElementById("detailBtn").addEventListener("click", expandDetails);
  document.getElementById("boosterBtn").addEventListener("click", applyVisualBooster);
  document.getElementById("structuredPromptBtn").addEventListener("click", () => {
    const box = document.getElementById("promptBox");
    box.value = buildPromptFromTemplate();
  });

  // Enhanced master button with template support
  document.getElementById("masterGenerateBtn").addEventListener("click", () => {
    if (templateSystemActive) {
      // Use enhanced template-based generation
      const fullPrompt = generateFullTemplatePrompt();
      document.getElementById("promptBox").value = fullPrompt;
      
      // Apply additional enhancements
      setTimeout(() => {
        applyStyleMoodMatrix();
        expandDetails();
        applyVisualBooster();
        copyToClipboard(document.getElementById("promptBox").value, "masterCopyIndicator");
      }, 100);
    } else {
      // Fall back to original system
      randomizePrompt();
      setTimeout(() => {
        refinePrompt();
        applyStyleMoodMatrix();
        expandDetails();
        applyVisualBooster();
        const finalPrompt = buildPromptFromTemplate();
        document.getElementById("promptBox").value = finalPrompt;
        copyToClipboard(finalPrompt, "masterCopyIndicator");
      }, 100);
    }
  });

  // Template system test button
  document.getElementById("templateTestBtn").addEventListener("click", () => {
    if (!templateSystemActive) {
      alert("Template system not available. Please ensure template-components.json and template-definitions.json are loaded.");
      return;
    }
    
    const styleSelect = document.getElementById("StyleSelect");
    const currentStyle = styleSelect ? styleSelect.value : null;
    const templateResult = generateTemplateClothing(currentStyle);
    
    document.getElementById("promptBox").value = templateResult;
    console.log("Template generated:", templateResult);
    
    // Show result with template info
    const templateId = getStyleAppropriateTemplate(currentStyle);
    alert(`Template Generated!\n\nTemplate: ${templateId}\nResult: "${templateResult}"\n\nCheck the prompt box for the full result.`);
  });

  // Full template mode button
  document.getElementById("templateOnlyBtn").addEventListener("click", () => {
    if (!templateSystemActive) {
      alert("Template system not available.");
      return;
    }
    
    const fullPrompt = generateFullTemplatePrompt();
    document.getElementById("promptBox").value = fullPrompt;
    copyToClipboard(fullPrompt);
    
    alert(`Full Template Mode!\n\n"${fullPrompt}"\n\nCopied to clipboard!`);
  });

  // Advanced section toggle
  const toggle = document.getElementById("advancedToggle");
  const content = document.getElementById("advancedContent");
  const icon = toggle.querySelector(".toggle-icon");

  toggle.addEventListener("click", () => {
    const expanded = content.classList.contains("expanded");
    if (expanded) {
      content.classList.remove("expanded");
      content.classList.add("collapsed");
      icon.classList.remove("expanded");
    } else {
      content.classList.remove("collapsed");
      content.classList.add("expanded");
      icon.classList.add("expanded");
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    await loadAllData();
    hideLoadingAndShowUI();
    initControls();
    setupEventListeners();
    
    // Log template system status
    if (templateSystemActive) {
      console.log("🎨 Template System Active!");
      console.log("Available colors:", getAllColors().length);
      console.log("Available garments:", getAllGarments().length);
      console.log("Template definitions loaded:", Object.keys(templateDefinitions.templates || {}).length);
    }
  } catch (err) {
    console.error("Error loading files:", err);
    showError(
      `Error loading data files: ${err.message}<br><br>Please make sure all files (data.json, categoryRefiners.json, matrix.json, boosterSlots.json, template-components.json, template-definitions.json) are in the same directory as this HTML file.`
    );
  }
});
