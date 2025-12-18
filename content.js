console.log("Email Writer Extension Loaded");

function getEmailContent() {
    const selectors = [
        '.h7',                  // Gmail subject/content header
        '.a3s.aiL',             // Gmail message body
        '[role="textbox"]',     // Gmail compose body
        '.Am.Al.editable'       // Fallback Gmail editor
    ];

    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content) {
            return content.innerText.trim();
        }
    }
    return '';
}

function findComposeToolbar() {
    const selectors = [
        '.aDh',                 // Gmail main toolbar
        '.btc',                 // Outlook toolbar
        '[role="toolbar"]',     // General toolbar
        '.gU.Up'                // Gmail alternative toolbar
    ];

    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar) {
            return toolbar;
        }
    }
    return null;
}

function createAIButton() {
    const button = document.createElement('div');
    button.className = 'T-J J-J5-Ji aoO v7 T-I-atl L3 ai-reply-button';
    button.textContent = 'AI Reply';
    button.style.marginLeft = '8px';
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    return button;
}

function injectButton() {
    // Remove existing AI button if present
    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove();

    const toolbar = findComposeToolbar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar found, injecting AI Button");
    const button = createAIButton();

    button.addEventListener('click', async () => {
        try {
            button.textContent = 'Generating...';
            button.style.pointerEvents = 'none';

            const emailContent = getEmailContent();
            console.log("Email Content:", emailContent);

            const response = await fetch('http://localhost:8080/api/email/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    emailContent: emailContent,
                    tone: "professional"
                })
            });

            if (!response.ok) {
                throw new Error('API Request Failed');
            }

            const generatedReply = await response.text();
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            } else {
                console.error("Compose box not found");
            }

        } catch (error) {
            console.error(error);
            alert('Failed to generate reply');
        } finally {
            button.textContent = 'AI Reply';
            button.style.pointerEvents = 'auto';
        }
    });

    toolbar.insertBefore(button, toolbar.firstChild);
}

// Mutation Observer: Detect when compose window is added
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElement = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh, .btc, [role="dialog"]') || node.querySelector('.aDh, .btc, [role="dialog"]'))
        );

        if (hasComposeElement) {
            console.log("Compose Window Detected");
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Try to inject if compose is already open on load
window.addEventListener('load', () => {
    setTimeout(injectButton, 1000);
});
