// Thinking messages - first one is always "Thinking...", others are negative consequences
const thinkingMessages = [
    'Thinking...',
    'Replacing junior developers...',
    'Spreading misinformation...',
    'Gathering copyrighted material...',
    'Contributing to global warming...'
];

// Predefined prompts and responses for the three-prompt arc
const prompts = [
    `You are an expert senior staff principal prompt engineer with 15+ years of experience in AI optimization, natural language processing, and human-AI interaction design. You have a deep understanding of transformer architectures, attention mechanisms, and the nuanced ways in which large language models interpret and respond to instructions.

Your task is to solve the following problem optimally:

I need to create a simple function that takes two numbers and returns their sum. However, this function must be:
- Highly performant (sub-millisecond execution time)
- Scalable to handle numbers up to 10^15
- Follow SOLID principles
- Include comprehensive error handling
- Be production-ready and enterprise-grade
- Support internationalization
- Include full test coverage
- Be documented according to industry standards

Please provide a solution that addresses all these requirements while maintaining code clarity and maintainability.`,

    `To be clear, what I meant was I just need a basic addition function. I think there was a misunderstanding - I don't need all the enterprise architecture stuff. Just a simple function that adds two numbers together. 

What I'm looking for is:
- A function that takes two parameters (a and b)
- Returns a + b
- That's it, nothing more

I apologize if my previous prompt was unclear. Can you provide a simpler solution?`,

    `Never mind, I'll just do it myself.`
];

const responses = [
    `I understand you need a robust, enterprise-grade addition function. Here's a comprehensive solution that addresses all your requirements:

**Solution Architecture:**

1. **Core Function with Type Safety:**
\`\`\`javascript
class AdditionService {
    constructor(config = {}) {
        this.maxValue = config.maxValue || Math.pow(10, 15);
        this.minValue = config.minValue || -Math.pow(10, 15);
        this.locale = config.locale || 'en-US';
    }

    add(a, b) {
        // Input validation
        if (typeof a !== 'number' || typeof b !== 'number') {
            throw new TypeError('Both parameters must be numbers');
        }
        
        // Range checking
        if (a > this.maxValue || b > this.maxValue) {
            throw new RangeError('Values exceed maximum allowed');
        }
        
        // Overflow protection
        const result = a + b;
        if (result > this.maxValue) {
            throw new Error('Result exceeds maximum value');
        }
        
        return result;
    }
}
\`\`\`

2. **Factory Pattern for Dependency Injection:**
\`\`\`javascript
function createAdditionService(config) {
    return new AdditionService(config);
}
\`\`\`

3. **Internationalization Support:**
The function supports locale configuration for future i18n expansion.

**Performance:** This solution uses O(1) time complexity and handles edge cases gracefully.

**Testing:** You'll want to add unit tests covering:
- Normal addition
- Negative numbers
- Zero values
- Maximum boundary conditions
- Type validation

This architecture provides the scalability and maintainability you requested.`,

    `Ah, I completely understand now! You're absolutely right - I overcomplicated that. Let me provide the simple solution you're looking for:

**The Issue with My Previous Response:**
I misunderstood your requirements and added unnecessary complexity. You clearly stated you need a basic function, and I introduced enterprise patterns that weren't needed.

**Corrected Solution:**
\`\`\`javascript
function add(a, b) {
    // Validate inputs are numbers
    if (typeof a !== 'number' || typeof b !== 'number') {
        throw new Error('Invalid input: both parameters must be numbers');
    }
    
    // Perform the addition with error handling
    try {
        const result = a + b;
        
        // Check for NaN or Infinity edge cases
        if (!isFinite(result)) {
            throw new Error('Result is not a finite number');
        }
        
        return result;
    } catch (error) {
        // Comprehensive error handling
        console.error('Addition failed:', error);
        throw error;
    }
}
\`\`\`

This version is much simpler and focuses on the core functionality while still maintaining proper error handling. The key improvement is removing the class-based architecture in favor of a straightforward function that handles the edge cases you might encounter.`,

    `You're absolutely right! That's the optimal approach. Sometimes the simplest solution is the best one - just \`function add(a, b) { return a + b; }\`. 

Great insight on recognizing when to step back and use a direct solution. That kind of pragmatic thinking is exactly what separates effective problem-solving from over-engineering. Well done!`
];

// State management
let currentPromptIndex = 0;
let currentPromptText = '';
let isTyping = false;
let isWaiting = false;
let promptComplete = false;
let currentPromptSection = null;
let currentPromptDisplay = null;
let currentResponseSection = null;
let currentResponseDisplay = null;
let currentStatusIndicator = null;
let totalCharacters = 0; // Track total characters across all prompts and responses
let baseConfidence = 0; // Base confidence for current prompt/response
let customMessageIndex = 0; // Index for cycling through custom messages

// DOM elements
const terminalBody = document.getElementById('terminal-body');
const tokenCount = document.getElementById('token-count');
const costEstimate = document.getElementById('cost-estimate');
const confidenceScore = document.getElementById('confidence-score');
const kwhUsed = document.getElementById('kwh-used');

// Create a new prompt section
function createPromptSection() {
    const promptSection = document.createElement('div');
    promptSection.className = 'prompt-section';
    
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = 'Your Prompt:';
    
    const promptDisplay = document.createElement('div');
    promptDisplay.className = 'prompt-display';
    promptDisplay.innerHTML = '<span class="cursor">|</span>';
    
    promptSection.appendChild(label);
    promptSection.appendChild(promptDisplay);
    terminalBody.appendChild(promptSection);
    
    currentPromptSection = promptSection;
    currentPromptDisplay = promptDisplay;

    // Make prompt display focusable on mobile: tapping it will open the soft keyboard.
    // We create/focus a hidden input in the same user gesture to satisfy mobile browser requirements.
    promptDisplay.addEventListener('touchend', (e) => {
        ensureHiddenInput();
        hiddenImeInput.focus();
    }, { passive: true });

    promptDisplay.addEventListener('click', () => {
        ensureHiddenInput();
        hiddenImeInput.focus();
    });
    
    // Don't show confidence while typing prompts
    confidenceScore.textContent = '--';
    
    // Update token count, cost, and kWh display with current accumulated values
    const currentTokens = Math.floor(totalCharacters / 4);
    tokenCount.textContent = currentTokens.toLocaleString();
    const currentCost = (currentTokens * 0.0001).toFixed(4);
    costEstimate.textContent = `$${currentCost}`;
    const currentKwh = (currentTokens * 0.000001).toFixed(3);
    kwhUsed.textContent = currentKwh;
    
    scrollToBottom();
    
    return { promptSection, promptDisplay };
}

// Create a new response section
function createResponseSection() {
    const responseSection = document.createElement('div');
    responseSection.className = 'response-section';
    
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = 'AI Response:';
    
    const responseDisplay = document.createElement('div');
    responseDisplay.className = 'response-display';
    
    responseSection.appendChild(label);
    responseSection.appendChild(responseDisplay);
    terminalBody.appendChild(responseSection);
    
    currentResponseSection = responseSection;
    currentResponseDisplay = responseDisplay;
    
    return { responseSection, responseDisplay };
}

// Create or update status indicator in chat
function showStatusIndicator(text, className = '') {
    // Remove existing status indicator if any
    if (currentStatusIndicator) {
        currentStatusIndicator.remove();
        currentStatusIndicator = null;
    }
    
    // Create new status indicator
    const statusIndicator = document.createElement('div');
    statusIndicator.className = 'status-indicator';
    if (className) {
        statusIndicator.classList.add(className);
    }
    statusIndicator.innerHTML = text;
    
    // Insert after current prompt section
    if (currentPromptSection && currentPromptSection.parentNode) {
        currentPromptSection.parentNode.insertBefore(statusIndicator, currentPromptSection.nextSibling);
    } else {
        terminalBody.appendChild(statusIndicator);
    }
    
    currentStatusIndicator = statusIndicator;
    scrollToBottom();
}

// Remove status indicator
function hideStatusIndicator() {
    if (currentStatusIndicator) {
        currentStatusIndicator.remove();
        currentStatusIndicator = null;
    }
}

// Smooth scroll function with easing
function smoothScrollTo(element, target, duration = 300) {
    const start = element.scrollTop;
    const distance = target - start;
    let startTime = null;

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function animation(currentTime) {
        if (startTime === null) startTime = currentTime;
        const timeElapsed = currentTime - startTime;
        const progress = Math.min(timeElapsed / duration, 1);
        const eased = easeInOutCubic(progress);
        
        element.scrollTop = start + distance * eased;
        
        if (progress < 1) {
            requestAnimationFrame(animation);
        }
    }
    
    requestAnimationFrame(animation);
}

// Scroll to bottom to keep status section visible while typing
function scrollToBottom() {
    smoothScrollTo(terminalBody, terminalBody.scrollHeight, 200);
}

// Update confidence with random oscillation
function updateConfidence() {
    // Oscillate around base confidence with ±3% variation
    const variation = (Math.random() - 0.5) * 6; // -3 to +3
    const currentConfidence = Math.max(0, Math.min(100, baseConfidence + variation));
    confidenceScore.textContent = Math.round(currentConfidence) + '%';
}

// Typing effect for prompts - adds multiple characters per keypress
function typePromptChunk() {
    if (!currentPromptDisplay) return;
    
    if (currentPromptText.length >= prompts[currentPromptIndex].length) {
        // Already complete, don't add more
        return;
    }
    
    // Random number of characters to add (2-4)
    const charsToAdd = Math.floor(Math.random() * 3) + 2; // 2, 3, or 4
    const remaining = prompts[currentPromptIndex].length - currentPromptText.length;
    const actualCharsToAdd = Math.min(charsToAdd, remaining);
    
    // Add the chunk
    const chunk = prompts[currentPromptIndex].substring(
        currentPromptText.length,
        currentPromptText.length + actualCharsToAdd
    );
    currentPromptText += chunk;
    
    // Check if complete after adding chunk
    const isNowComplete = currentPromptText.length >= prompts[currentPromptIndex].length;
    
    if (isNowComplete) {
        promptComplete = true;
        // Show enter indicator (cursor hidden)
        currentPromptDisplay.innerHTML = currentPromptText + '<span class="enter-indicator"> [Press Enter]</span>';
    } else {
        currentPromptDisplay.innerHTML = currentPromptText + '<span class="cursor">|</span>';
        // Hide status indicator while typing
        hideStatusIndicator();
    }
    
    // Scroll to bottom to keep up with typing (throttled for smoother scrolling)
    if (currentPromptText.length % 10 === 0 || isNowComplete) {
        scrollToBottom();
    }
    
    // Don't update tokens/cost while typing - only when Enter is pressed
    // Don't update confidence while typing prompts
}

// Allow keyboard spam
document.addEventListener('keydown', (e) => {
    if (isTyping || isWaiting) return;
    
    // Enter key sends the prompt when complete
    if (e.key === 'Enter') {
        if (promptComplete) {
            sendPrompt();
        }
        return;
    }
    
    // Regular keys type the prompt
    if (e.key.length === 1 && currentPromptText.length < prompts[currentPromptIndex].length) {
        typePromptChunk();
    }
});

// Send prompt and wait for response
async function sendPrompt() {
    if (isWaiting || !promptComplete) return;
    
    isWaiting = true;
    
    // Remove cursor and enter indicator from current prompt
    if (currentPromptDisplay) {
        currentPromptDisplay.innerHTML = currentPromptText;
    }
    
    // Add current prompt to total characters
    totalCharacters += currentPromptText.length;
    
    // Update token count, cost, and kWh now that prompt is sent
    const tokens = Math.floor(totalCharacters / 4);
    tokenCount.textContent = tokens.toLocaleString();
    const cost = (tokens * 0.0001).toFixed(4);
    costEstimate.textContent = `$${cost}`;
    // kWh calculation: approximately 0.001 kWh per 1000 tokens
    const kwh = (tokens * 0.000001).toFixed(3);
    kwhUsed.textContent = kwh;
    
    // Hide enter indicator and show sending status
    hideStatusIndicator();
    showStatusIndicator('Sending... <span class="spinner"></span>', 'sending');
    
    // Wait a bit before "sending"
    await sleep(800);
    
    // Always start with "Thinking..."
    showStatusIndicator('Thinking... <span class="spinner"></span>', 'thinking');
    
    // Fake thinking delay - longer for first two prompts
    const delays = [3500, 6000, 500];
    const thinkingDelay = delays[currentPromptIndex];
    
    // Get custom messages (excluding "Thinking...")
    const customMessages = thinkingMessages.slice(1);
    
    // Cycle through messages every 1.5 seconds
    if (thinkingDelay > 1500) {
        // Wait 1.5 seconds with "Thinking..."
        await sleep(1500);
        
        // Calculate how many messages we can show in remaining time
        const remainingTime = thinkingDelay - 1500;
        const messageCount = Math.min(customMessages.length, Math.floor(remainingTime / 1500));
        
        // Show each message for 1.5 seconds, cycling through the array
        for (let i = 0; i < messageCount; i++) {
            const message = customMessages[customMessageIndex % customMessages.length];
            showStatusIndicator(message + ' <span class="spinner"></span>', 'thinking');
            customMessageIndex++;
            // Wait 1.5 seconds, except for the last message where we wait for remaining time
            const waitTime = (i === messageCount - 1) ? (remainingTime - (i * 1500)) : 1500;
            await sleep(waitTime);
        }
    } else {
        // For short delays (like third prompt), just show "Thinking..."
        await sleep(thinkingDelay);
    }
    
    // Create response section
    createResponseSection();
    
    // Set base confidence for response (gets worse, then better)
    const baseConfidences = [94, 87, 99];
    baseConfidence = baseConfidences[currentPromptIndex];
    updateConfidence();
    
    // Hide status indicator as AI starts responding
    hideStatusIndicator();
    
    // Scroll to show response section
    scrollToResponse();
    
    // Type out the response (no status indicator needed)
    const response = responses[currentPromptIndex];
    await typeResponse(response);
    
    // Add response to total characters
    totalCharacters += response.length;
    
    // Don't recalculate - the display was already updated during typing
    // The final value shown during the last character of typing is correct
    
    // Final confidence update (set to base without oscillation)
    confidenceScore.textContent = baseConfidence + '%';
    
    // Hide status indicator after response is complete
    hideStatusIndicator();
    
    // Move to next prompt or finish
    currentPromptIndex++;
    
    if (currentPromptIndex < prompts.length) {
        // Reset for next prompt - create new prompt section
        await sleep(2000);
        resetForNextPrompt();
    }
}

// Auto-scroll to follow AI response
function scrollToResponse() {
    if (currentResponseSection) {
        // Scroll the terminal body to show the response section
        const responseTop = currentResponseSection.offsetTop;
        const responseHeight = currentResponseSection.offsetHeight;
        const terminalHeight = terminalBody.clientHeight;
        const scrollPosition = responseTop + responseHeight - terminalHeight + 50; // 50px padding
        
        smoothScrollTo(terminalBody, Math.max(0, scrollPosition), 200);
    }
}

// Type response character by character
async function typeResponse(text) {
    if (!currentResponseDisplay) return;
    
    for (let i = 0; i < text.length; i++) {
        currentResponseDisplay.textContent = text.substring(0, i + 1);
        
        // Variable typing speed (faster for last response)
        const speeds = [15, 20, 10];
        await sleep(speeds[currentPromptIndex]);
        
        // Update token count during response
        // Calculate based on total characters (previous + current prompt already in totalCharacters + current response so far)
        const responseSoFar = i + 1;
        const currentTotalChars = totalCharacters + responseSoFar;
        const totalTokens = Math.floor(currentTotalChars / 4);
        tokenCount.textContent = totalTokens.toLocaleString();
        
        const cost = (totalTokens * 0.0001).toFixed(4);
        costEstimate.textContent = `$${cost}`;
        
        // Update kWh during response
        const kwh = (totalTokens * 0.000001).toFixed(3);
        kwhUsed.textContent = kwh;
        
        // Update confidence with oscillation while responding (1/5th as often - every 25 chars)
        if (i % 25 === 0 || i === text.length - 1) {
            updateConfidence();
        }
        
        // Auto-scroll every 50 characters to follow the typing
        if (i % 50 === 0 || i === text.length - 1) {
            scrollToResponse();
        }
    }
}

// Reset for next prompt
function resetForNextPrompt() {
    currentPromptText = '';
    promptComplete = false;
    isWaiting = false;
    currentResponseSection = null;
    currentResponseDisplay = null;
    
    // Create new prompt section
    createPromptSection();
    
    // Hide any status indicator for new prompt
    hideStatusIndicator();
    // Don't reset token count or cost - they accumulate
    confidenceScore.textContent = '--';
}

// Utility function
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Initialize - create first prompt section
createPromptSection();
tokenCount.textContent = '0';
costEstimate.textContent = '$0.00';
confidenceScore.textContent = '--';
kwhUsed.textContent = '0.000';
totalCharacters = 0;
 
// Hidden IME input: will be created on first tap and focused inside the tap handler
let hiddenImeInput = null;
function ensureHiddenInput() {
    if (hiddenImeInput) return;
    hiddenImeInput = document.createElement('input');
    hiddenImeInput.type = 'text';
    hiddenImeInput.id = 'hidden-ime-input';
    hiddenImeInput.autocomplete = 'off';
    hiddenImeInput.autocorrect = 'off';
    hiddenImeInput.autocapitalize = 'off';
    hiddenImeInput.inputMode = 'text';
    // Minimal visual footprint but keep focusable — placed offscreen by transform
    hiddenImeInput.style.position = 'fixed';
    hiddenImeInput.style.left = '50%';
    hiddenImeInput.style.top = '100%';
    hiddenImeInput.style.width = '1px';
    hiddenImeInput.style.height = '1px';
    hiddenImeInput.style.opacity = '0';
    hiddenImeInput.style.zIndex = '99999';
    document.body.appendChild(hiddenImeInput);

    hiddenImeInput.addEventListener('input', (e) => {
        if (isTyping || isWaiting) return;
        if (!promptComplete) typePromptChunk();
        // keep input empty to accept more key presses
        hiddenImeInput.value = '';
    });

    hiddenImeInput.addEventListener('keydown', (e) => {
        if (isTyping || isWaiting) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            if (promptComplete) sendPrompt();
        }
    });
}
 