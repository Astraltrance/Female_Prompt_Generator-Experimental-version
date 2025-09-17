// ADD THIS CODE TO YOUR EXISTING index.html JAVASCRIPT SECTION
// Place this after your existing loadAllData() function

// Template system variables (add to global scope)
let templateComponents = {};
let templateDefinitions = {};

// Add these files to your loadAllData() function
async function loadAllData() {
  const files = [
    { name: "data.json", variable: "data" },
    { name: "categoryRefiners.json", variable: "categoryRefiners" },
    { name: "matrix.json", variable: "matrix" },
    { name: "boosterSlots.json", variable: "boosterSlots" },
    // ADD THESE NEW LINES:
    { name: "template-components.json", variable: "templateComponents" },
    { name: "template-definitions.json", variable: "templateDefinitions" }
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
      // ADD THESE NEW CASES:
      case "templateComponents": templateComponents = jsonData; break;
      case "templateDefinitions": templateDefinitions = jsonData; break;
    }
  });
}

// NEW TEMPLATE SYSTEM FUNCTIONS
// Add these functions after your existing functions

// Helper function to get random item from array
function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Get all colors from all categories
function getAllColors() {
  return Object.values(templateComponents.colors).flat();
}

// Get all garments from all categories  
function getAllGarments() {
  return Object.values(templateComponents.garments).flat();
}

// Get random detail from specific category
function getRandomDetail(category = null) {
  if (category && templateComponents.details[category]) {
    return getRandomItem(templateComponents.details[category]);
  }
  // Get random detail from any category
  const allDetails = Object.values(templateComponents.details).flat();
  return getRandomItem(allDetails);
}

// Get style-appropriate template
function getStyleAppropriateTemplate(selectedStyle) {
  const styleMapping = templateDefinitions.template_selection.by_style;
  
  // Find matching style or default to Modern Realistic
  let availableTemplates = styleMapping["Modern Realistic"]; // default
  
  Object.keys(styleMapping).forEach(styleKey => {
    if (selectedStyle && selectedStyle.toLowerCase().includes(styleKey.toLowerCase())) {
      availableTemplates = styleMapping[styleKey];
    }
  });
  
  return getRandomItem(availableTemplates);
}

// Main template generation function
function generateTemplateClothing(styleContext = null) {
  // Select appropriate template
  const templateId = getStyleAppropriateTemplate(styleContext);
  
  // Get the template pattern
  const templateObj = findTemplate(templateId);
  if (!templateObj) {
    console.warn(`Template ${templateId} not found, using fallback`);
    return generateFallbackClothing();
  }
  
  let pattern = templateObj.pattern;
  
  // Replace placeholders with components
  pattern = pattern.replace(/\[COLOR\]/g, () => getRandomItem(getAllColors()));
  pattern = pattern.replace(/\[COLOR2\]/g, () => getRandomItem(getAllColors()));
  pattern = pattern.replace(/\[MATERIAL\]/g, () => getRandomItem(templateComponents.materials));
  pattern = pattern.replace(/\[MATERIAL2\]/g, () => getRandomItem(templateComponents.materials));
  pattern = pattern.replace(/\[GARMENT\]/g, () => getRandomItem(getAllGarments()));
  pattern = pattern.replace(/\[GARMENT2\]/g, () => getRandomItem(getAllGarments()));
  pattern = pattern.replace(/\[STYLE\]/g, () => getRandomItem(templateComponents.styles));
  pattern = pattern.replace(/\[DETAIL\]/g, () => getRandomDetail());
  pattern = pattern.replace(/\[DETAIL2\]/g, () => getRandomDetail());
  pattern = pattern.replace(/\[CONSTRUCTION\]/g, () => getRandomDetail('construction'));
  pattern = pattern.replace(/\[NECKLINE\]/g, () => getRandomDetail('necklines'));
  pattern = pattern.replace(/\[EMBELLISHMENT\]/g, () => getRandomDetail('embellishments'));
  
  return pattern;
}

// Helper function to find template by ID
function findTemplate(templateId) {
  const templates = templateDefinitions.templates;
  for (const family of Object.values(templates)) {
    if (family[templateId]) {
      return family[templateId];
    }
  }
  return null;
}

// Fallback to original system if template fails
function generateFallbackClothing() {
  // Use your existing clothing generation
  const clothingCategory = data.Clothing;
  if (clothingCategory && typeof clothingCategory === "object") {
    const subcategories = Object.values(clothingCategory).flat();
    return getRandomItem(subcategories);
  }
  return "wearing a stylish outfit"; // ultimate fallback
}

// INTEGRATION WITH EXISTING SYSTEM
// Add this to your existing randomizePrompt() function

// MODIFY your existing randomizePrompt function to include this:
function randomizePrompt() {
  orderedKeys.forEach((key) => {
    const select = document.getElementById(key.replace(/\s/g, "") + "Select");
    if (!select) return;

    // SPECIAL HANDLING FOR CLOTHING CATEGORY
    if (key === "Clothing") {
      // Use template system instead of fixed options
      const styleSelect = document.getElementById("StyleSelect");
      const currentStyle = styleSelect ? styleSelect.value : null;
      
      // Generate using template system
      const templateClothing = generateTemplateClothing(currentStyle);
      
      // Set the value (you may need to add this option dynamically)
      select.value = templateClothing;
      return;
    }

    // Handle other categories as before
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

    const options = Array.from(select.options).filter((o) => !o.disabled && o.value);
    if (options.length > 0) {
      const randomOption = options[Math.floor(Math.random() * options.length)];
      select.value = randomOption.value;
    }
  });
  updatePrompt();
}

// ADD NEW BUTTON TO YOUR HTML
// Add this button to test template generation:

function addTemplateTestButton() {
  const masterSection = document.getElementById("masterSection");
  if (masterSection) {
    const testButton = document.createElement("button");
    testButton.id = "templateTestBtn";
    testButton.className = "btn btn-warning";
    testButton.innerHTML = '<span class="emoji">🎨</span> Generate Template Clothing';
    testButton.title = "Test the new template clothing generation system";
    
    testButton.addEventListener("click", () => {
      const styleSelect = document.getElementById("StyleSelect");
      const currentStyle = styleSelect ? styleSelect.value : null;
      const templateResult = generateTemplateClothing(currentStyle);
      
      // Show result in prompt box
      const promptBox = document.getElementById("promptBox");
      promptBox.value = templateResult;
      
      console.log("Template generated:", templateResult);
      alert(`Template Generated:\n"${templateResult}"`);
    });
    
    masterSection.appendChild(testButton);
  }
}

// ADD THIS TO YOUR setupEventListeners() function
// Call this after your existing event listeners:
addTemplateTestButton();