
/* ==================================
   BLOOMPATH AI
   COMPLETE MAIN JAVASCRIPT
   CHAT, MEMORY, FILES, IMAGES, EMOJIS,
   TYPING, VOICE & CUSTOM POPUPS
================================== */

const screens = document.querySelectorAll(".screen");

let currentPage = 0;
let currentUser = "";
let chats = [];
let activeChatId = null;
let isSending = false;
let selectedFile = null;

let selectedVoiceLanguage =
    localStorage.getItem("bloompath_voice_language") || "";

let isListening = false;
let isConvertingUrdu = false;
let mediaRecorder = null;
let audioChunks = [];
let recordingStream = null;
let openLanguageAfterStop = false;

const HISTORY_KEY = "bloompath_chats";
const USER_KEY = "bloompath_user";
const ACTIVE_CHAT_KEY = "bloompath_active_chat";
const VOICE_LANGUAGE_KEY = "bloompath_voice_language";

const API_URL = "http://localhost:3000";


/* ==================================
   BLOOMPATH CUSTOM POPUP SYSTEM
================================== */

function addBloomPopupStyles() {
    if (document.getElementById("bloomPopupStyles")) return;

    const style = document.createElement("style");
    style.id = "bloomPopupStyles";

    style.textContent = `
        .bloom-popup-overlay {
            position:fixed;
            inset:0;
            z-index:999999;
            display:flex;
            align-items:center;
            justify-content:center;
            padding:20px;
            background:rgba(40,20,55,.48);
            backdrop-filter:blur(7px);
            animation:bloomPopupFade .2s ease;
        }

        .bloom-popup-box {
            width:min(390px,100%);
            padding:27px;
            border-radius:23px;
            background:#fffaff;
            color:#60466f;
            box-shadow:0 15px 55px rgba(70,35,90,.25);
            animation:bloomPopupUp .25s ease;
            box-sizing:border-box;
        }

        .bloom-popup-icon {
            width:53px;
            height:53px;
            margin:0 auto 13px;
            display:flex;
            align-items:center;
            justify-content:center;
            border-radius:17px;
            background:#f0e3f7;
            font-size:25px;
        }

        .bloom-popup-box h3 {
            margin:0 0 9px;
            text-align:center;
            font-size:21px;
            color:#8750aa;
        }

        .bloom-popup-box p {
            margin:0 0 19px;
            text-align:center;
            color:#897693;
            font-size:14px;
            line-height:1.6;
            overflow-wrap:anywhere;
        }

        .bloom-popup-input {
            width:100%;
            box-sizing:border-box;
            padding:13px 15px;
            border:2px solid #e4cfea;
            border-radius:13px;
            outline:none;
            background:#fff;
            color:#60466f;
            font-size:14px;
            margin-bottom:17px;
        }

        .bloom-popup-input:focus {
            border-color:#a66bc4;
            box-shadow:0 0 0 3px rgba(166,107,196,.12);
        }

        .bloom-popup-actions {
            display:flex;
            gap:10px;
            margin-top:15px;
        }

        .bloom-popup-btn {
            flex:1;
            padding:12px;
            border:none;
            border-radius:12px;
            cursor:pointer;
            font-size:14px;
            font-weight:600;
            transition:.2s;
        }

        .bloom-popup-primary {
            background:linear-gradient(135deg,#a66bc4,#8750aa);
            color:white;
        }

        .bloom-popup-primary:hover {
            filter:brightness(1.06);
            transform:translateY(-1px);
        }

        .bloom-popup-secondary {
            background:#f1e8f7;
            color:#80549a;
        }

        .bloom-popup-secondary:hover {
            background:#e4cfea;
        }

        .bloom-popup-toast {
            position:fixed;
            z-index:1000000;
            bottom:25px;
            left:50%;
            transform:translateX(-50%);
            width:max-content;
            max-width:calc(100% - 40px);
            padding:14px 20px;
            border-radius:14px;
            background:#8750aa;
            color:white;
            box-shadow:0 8px 28px rgba(70,35,90,.22);
            font-size:14px;
            animation:bloomPopupFade .25s ease;
            overflow-wrap:anywhere;
        }

        @keyframes bloomPopupFade {
            from { opacity:0; }
            to { opacity:1; }
        }

        @keyframes bloomPopupUp {
            from {
                opacity:0;
                transform:translateY(12px);
            }
            to {
                opacity:1;
                transform:translateY(0);
            }
        }
    `;

    document.head.appendChild(style);
}


function bloomPopup(options = {}) {
    addBloomPopupStyles();

    return new Promise(resolve => {
        const {
            title = "BloomPath AI",
            message = "",
            icon = "🌸",
            input = false,
            placeholder = "",
            value = "",
            confirmText = "Okay",
            cancelText = "Cancel",
            showCancel = false
        } = options;

        const overlay = document.createElement("div");
        overlay.className = "bloom-popup-overlay";

        const box = document.createElement("div");
        box.className = "bloom-popup-box";

        const iconElement = document.createElement("div");
        iconElement.className = "bloom-popup-icon";
        iconElement.textContent = icon;

        const heading = document.createElement("h3");
        heading.textContent = title;

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        box.append(iconElement, heading, paragraph);

        let textInput = null;

        if (input) {
            textInput = document.createElement("input");
            textInput.className = "bloom-popup-input";
            textInput.type = "text";
            textInput.placeholder = placeholder;
            textInput.value = value;
            box.appendChild(textInput);
        }

        const actions = document.createElement("div");
        actions.className = "bloom-popup-actions";

        if (showCancel) {
            const cancel = document.createElement("button");
            cancel.type = "button";
            cancel.className =
                "bloom-popup-btn bloom-popup-secondary";
            cancel.textContent = cancelText;

            cancel.onclick = () => {
                overlay.remove();
                resolve(null);
            };

            actions.appendChild(cancel);
        }

        const confirm = document.createElement("button");
        confirm.type = "button";
        confirm.className =
            "bloom-popup-btn bloom-popup-primary";
        confirm.textContent = confirmText;

        confirm.onclick = () => {
            const result = input ? textInput.value.trim() : true;

            if (input && !result) {
                textInput.focus();
                textInput.style.borderColor = "#d65b75";
                return;
            }

            overlay.remove();
            resolve(result);
        };

        actions.appendChild(confirm);
        box.appendChild(actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                overlay.remove();
                resolve(null);
            }
        });

        if (textInput) {
            textInput.focus();

            textInput.addEventListener("keydown", event => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    confirm.click();
                }
            });
        }
    });
}


function bloomNotify(message, title = "BloomPath AI", icon = "🌸") {
    addBloomPopupStyles();

    const toast = document.createElement("div");
    toast.className = "bloom-popup-toast";
    toast.textContent = icon + " " + title + ": " + message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = ".3s";
        setTimeout(() => toast.remove(), 350);
    }, 3500);
}


function bloomAlert(message) {
    return bloomPopup({
        title: "BloomPath AI",
        message: String(message),
        icon: "🌸",
        confirmText: "Got it"
    });
}


/* Replace browser alert with BloomPath popup */

window.alert = function(message) {
    bloomAlert(message);
};


/* ==================================
   PAGE NAVIGATION
================================== */

window.goTo = function(page) {
    if (page < 0 || page >= screens.length || page === currentPage) return;

    const direction = page > currentPage ? 1 : -1;

    screens[currentPage].classList.remove("active");
    screens[currentPage].classList.add(
        direction > 0 ? "exit-left" : "exit-right"
    );

    screens[page].classList.remove("exit-left", "exit-right");
    screens[page].classList.add("active");

    currentPage = page;

    if (page === 4) {
        renderHistory();
        renderMessages();
    }

    setTimeout(() => {
        screens.forEach((screen, index) => {
            if (index !== currentPage) {
                screen.classList.remove("exit-left", "exit-right");
            }
        });
    }, 700);
};


/* ==================================
   STORAGE
================================== */

function loadChats() {
    try {
        const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
        chats = Array.isArray(saved) ? saved : [];

        chats = chats.filter(chat =>
            chat && chat.id && chat.user && Array.isArray(chat.messages)
        );

        chats.forEach(chat => {
            chat.title = chat.title || "New Chat";
            chat.createdAt = chat.createdAt || new Date().toISOString();
            chat.updatedAt = chat.updatedAt || chat.createdAt;
            chat.documentContext = chat.documentContext || "";
        });

    } catch (error) {
        console.error("Chat history loading error:", error);
        chats = [];
    }
}

function saveChats() {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(chats));
    } catch (error) {
        console.error("Chat saving error:", error);
        bloomAlert("Unable to save chat history. Browser storage may be full.");
    }
}

function saveActiveChat() {
    if (activeChatId) {
        localStorage.setItem(ACTIVE_CHAT_KEY, activeChatId);
    } else {
        localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
}


/* ==================================
   LOGIN
================================== */

window.startChat = function() {
    const input = document.getElementById("nicknameInput");
    const nickname = input.value.trim();

    if (!nickname) {
        bloomAlert("Please enter your nickname.");
        input.focus();
        return;
    }

    currentUser = nickname;
    localStorage.setItem(USER_KEY, nickname);

    document.getElementById("userGreeting").textContent =
        "Welcome, " + nickname + "! ♡";

    loadChats();

    const savedChatId = localStorage.getItem(ACTIVE_CHAT_KEY);

    const savedChat = chats.find(chat =>
        chat.id === savedChatId && chat.user === currentUser
    );

    const latestChat = chats
        .filter(chat => chat.user === currentUser)
        .sort((a, b) =>
            new Date(b.updatedAt) - new Date(a.updatedAt)
        )[0];

    if (savedChat) {
        activeChatId = savedChat.id;
    } else if (latestChat) {
        activeChatId = latestChat.id;
    } else {
        startNewChat();
    }

    saveActiveChat();
    renderHistory();
    renderMessages();
    goTo(4);
};


/* ==================================
   NEW CHAT
================================== */

window.startNewChat = function() {
    if (!currentUser) {
        bloomAlert("Please enter your nickname first.");
        return;
    }

    closeSettings();
    clearSelectedFile();

    const chat = {
        id: Date.now().toString() +
            Math.random().toString(36).slice(2, 9),
        user: currentUser,
        title: "New Chat",
        messages: [],
        documentContext: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    chats.unshift(chat);
    activeChatId = chat.id;

    saveChats();
    saveActiveChat();
    renderHistory();
    renderMessages();

    document.getElementById("sidebar").classList.remove("open");
};


/* ==================================
   CURRENT CHAT
================================== */

function getActiveChat() {
    return chats.find(chat => chat.id === activeChatId);
}

function getChatById(id) {
    return chats.find(chat => chat.id === id);
}


/* ==================================
   ADD MESSAGE
================================== */

function addMessageToChat(chatId, text, type) {
    const chat = getChatById(chatId);
    if (!chat) return;

    chat.messages.push({
        text: String(text),
        type,
        time: new Date().toISOString()
    });

    if (chat.title === "New Chat" && type === "user") {
        chat.title = String(text).slice(0, 32);
    }

    chat.updatedAt = new Date().toISOString();

    saveChats();

    if (activeChatId === chatId) {
        renderMessages();
    }

    renderHistory();
}

function addMessage(text, type) {
    if (activeChatId) {
        addMessageToChat(activeChatId, text, type);
    }
}


/* ==================================
   DISPLAY MESSAGES
================================== */

function renderMessages() {
    const chat = getActiveChat();
    const messages = document.getElementById("chatMessages");
    const welcome = document.getElementById("chatWelcome");

    if (!messages || !welcome) return;

    messages.innerHTML = "";

    if (!chat || chat.messages.length === 0) {
        welcome.style.display = "block";
        messages.style.display = "none";
        return;
    }

    welcome.style.display = "none";
    messages.style.display = "flex";

    chat.messages.forEach(item => {
        const element = document.createElement("div");
        element.className = "message " + item.type;
        element.textContent = item.text;
        messages.appendChild(element);
    });

    messages.scrollTop = messages.scrollHeight;
}


/* ==================================
   TYPING INDICATOR
================================== */

function addTypingAnimationCSS() {
    if (document.getElementById("bloomTypingCSS")) return;

    const style = document.createElement("style");
    style.id = "bloomTypingCSS";

    style.textContent = `
        .bloom-typing-indicator {
            display:flex;
            align-items:center;
            gap:5px;
            width:fit-content;
            min-width:65px;
            padding:13px 16px;
            margin:8px 0;
            border-radius:16px;
            background:rgba(190,160,220,0.20);
            animation:bloomTypingAppear .25s ease;
        }

        .bloom-typing-indicator span {
            display:block;
            width:8px;
            height:8px;
            border-radius:50%;
            background:#A47AC5;
            animation:bloomDotBounce 1.2s infinite ease-in-out;
        }

        .bloom-typing-indicator span:nth-child(2) {
            animation-delay:.2s;
        }

        .bloom-typing-indicator span:nth-child(3) {
            animation-delay:.4s;
        }

        @keyframes bloomDotBounce {
            0%,60%,100% { transform:translateY(0); opacity:.5; }
            30% { transform:translateY(-6px); opacity:1; }
        }

        @keyframes bloomTypingAppear {
            from { opacity:0; transform:translateY(6px); }
            to { opacity:1; transform:translateY(0); }
        }
    `;

    document.head.appendChild(style);
}

function showTypingIndicator(chatId) {
    if (activeChatId !== chatId) return;

    const messages = document.getElementById("chatMessages");
    const welcome = document.getElementById("chatWelcome");

    if (!messages || !welcome) return;

    addTypingAnimationCSS();

    welcome.style.display = "none";
    messages.style.display = "flex";

    const indicator = document.createElement("div");
    indicator.id = "bloomTypingIndicator";
    indicator.className = "message bot bloom-typing-indicator";
    indicator.setAttribute("aria-label", "BloomPath AI is typing");

    for (let i = 0; i < 3; i++) {
        const dot = document.createElement("span");
        indicator.appendChild(dot);
    }

    messages.appendChild(indicator);
    messages.scrollTop = messages.scrollHeight;
}

function hideTypingIndicator() {
    const indicator = document.getElementById("bloomTypingIndicator");
    if (indicator) indicator.remove();
}


/* ==================================
   HISTORY
================================== */

function renderHistory() {
    const history = document.getElementById("chatHistory");
    const settingsHistory = document.getElementById("settingsHistory");

    if (!history || !settingsHistory) return;

    history.innerHTML = "";
    settingsHistory.innerHTML = "";

    const userChats = chats
        .filter(chat => chat.user === currentUser)
        .sort((a, b) =>
            new Date(b.updatedAt) - new Date(a.updatedAt)
        );

    if (userChats.length === 0) {
        history.innerHTML =
            '<p class="empty-history">Your chats will appear here.</p>';

        settingsHistory.innerHTML =
            "<p>No chat history available.</p>";

        return;
    }

    userChats.forEach(chat => {
        const item = document.createElement("div");

        item.className = "history-item" +
            (chat.id === activeChatId ? " selected" : "");

        const openButton = document.createElement("button");
        openButton.className = "history-open";
        openButton.textContent = "☰ " + chat.title;
        openButton.onclick = () => openChat(chat.id);

        const deleteButton = document.createElement("button");
        deleteButton.className = "history-delete";
        deleteButton.textContent = "✕";
        deleteButton.title = "Delete this chat";
        deleteButton.onclick = () => deleteChat(chat.id);

        item.appendChild(openButton);
        item.appendChild(deleteButton);
        history.appendChild(item);

        const settingItem = document.createElement("div");
        settingItem.className = "settings-history-item";
        settingItem.textContent = chat.title;
        settingsHistory.appendChild(settingItem);
    });
}


/* ==================================
   OPEN CHAT
================================== */

window.openChat = function(id) {
    const chat = getChatById(id);

    if (!chat || chat.user !== currentUser) return;

    activeChatId = id;

    saveActiveChat();
    closeSettings();
    clearSelectedFile();
    renderHistory();
    renderMessages();

    document.getElementById("sidebar").classList.remove("open");
};


/* ==================================
   DELETE CHAT
================================== */

window.deleteChat = async function(id) {
    const confirmed = await bloomPopup({
        title: "Delete Conversation",
        message: "Do you really want to delete this conversation?",
        icon: "💜",
        confirmText: "Delete",
        cancelText: "Cancel",
        showCancel: true
    });

    if (!confirmed) return;

    chats = chats.filter(chat => chat.id !== id);

    if (activeChatId === id) {
        activeChatId = null;

        const remaining = chats
            .filter(chat => chat.user === currentUser)
            .sort((a, b) =>
                new Date(b.updatedAt) - new Date(a.updatedAt)
            )[0];

        if (remaining) {
            activeChatId = remaining.id;
            saveChats();
            saveActiveChat();
            renderMessages();
        } else {
            saveChats();
            startNewChat();
        }
    } else {
        saveChats();
    }

    renderHistory();
};


/* ==================================
   CLEAR HISTORY
================================== */

window.clearAllHistory = async function() {
    const confirmed = await bloomPopup({
        title: "Clear All History",
        message: "Are you sure you want to clear all your chat history? This action cannot be undone.",
        icon: "🗑️",
        confirmText: "Clear History",
        cancelText: "Cancel",
        showCancel: true
    });

    if (!confirmed) return;

    chats = chats.filter(chat => chat.user !== currentUser);
    activeChatId = null;

    saveChats();
    saveActiveChat();

    startNewChat();
    renderHistory();

    bloomNotify(
        "Your chat history has been cleared.",
        "Success",
        "✅"
    );
};


/* ==================================
   SETTINGS
================================== */

window.openSettings = function() {
    document.getElementById("settingsPanel").classList.add("show");
    renderHistory();
};

window.closeSettings = function() {
    document.getElementById("settingsPanel").classList.remove("show");
};


/* ==================================
   MOBILE SIDEBAR
================================== */

window.toggleSidebar = function() {
    document.getElementById("sidebar").classList.toggle("open");
};


/* ==================================
   ERROR MESSAGE
================================== */

function showChatError(chatId, message) {
    if (activeChatId !== chatId) return;

    const messages = document.getElementById("chatMessages");
    const welcome = document.getElementById("chatWelcome");

    if (!messages || !welcome) return;

    welcome.style.display = "none";
    messages.style.display = "flex";

    const element = document.createElement("div");
    element.className = "message bot";
    element.textContent = message;
    element.style.opacity = "0.8";

    messages.appendChild(element);
    messages.scrollTop = messages.scrollHeight;
}


/* ==================================
   DOCUMENT AND IMAGE UPLOAD
================================== */

window.triggerFileUpload = function(type) {
    let input;

    if (type === "document") {
        input = document.getElementById("documentInput");
    } else if (type === "image") {
        input = document.getElementById("imageInput");
    } else {
        input = document.getElementById("generalFileInput");
    }

    if (input) input.click();
};


function showFilePreview(file) {
    const area = document.querySelector(".chat-input-area");
    if (!area) return;

    let preview = document.getElementById("filePreview");

    if (!preview) {
        preview = document.createElement("div");
        preview.id = "filePreview";

        preview.style.cssText = `
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:12px;
            padding:10px 14px;
            margin:8px 0;
            border-radius:12px;
            background:rgba(190,160,220,0.18);
            color:inherit;
            font-size:13px;
        `;

        const inputRow = area.querySelector(".input-row");

        if (inputRow) {
            area.insertBefore(preview, inputRow);
        } else {
            area.appendChild(preview);
        }
    }

    const name = document.createElement("span");
    name.textContent = "📎 " + file.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "✕";
    remove.title = "Remove attachment";
    remove.style.cssText = `
        border:none;
        background:transparent;
        cursor:pointer;
        font-size:17px;
    `;

    remove.onclick = clearSelectedFile;

    preview.replaceChildren(name, remove);
}


function clearSelectedFile() {
    selectedFile = null;

    const preview = document.getElementById("filePreview");
    if (preview) preview.remove();

    [
        "documentInput",
        "generalFileInput",
        "imageInput"
    ].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = "";
    });
}


window.handleFileUpload = function(input) {
    if (!input.files || !input.files.length) return;

    const file = input.files[0];
    const extension = file.name.split(".").pop().toLowerCase();

    const allowedExtensions = [
        "pdf", "docx", "txt",
        "jpg", "jpeg", "png", "webp"
    ];

    if (!allowedExtensions.includes(extension)) {
        bloomAlert(
            "Please select PDF, DOCX, TXT, JPG, JPEG, PNG or WEBP."
        );
        input.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        bloomAlert("File size must be 10 MB or less.");
        input.value = "";
        return;
    }

    const isImage = [
        "jpg", "jpeg", "png", "webp"
    ].includes(extension);

    if (
        isImage &&
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
        bloomAlert("Invalid image format. Please select JPG, PNG or WEBP.");
        input.value = "";
        return;
    }

    selectedFile = file;
    showFilePreview(file);

    const chatInput = document.getElementById("chatInput");

    if (!chatInput.value.trim()) {
        chatInput.value = isImage
            ? "Please analyze this image and describe what you see."
            : "Please review this document: " + file.name;
    }

    chatInput.focus();
};


/* ==================================
   SHARE LINK - CUSTOM POPUP
================================== */

window.addLink = async function() {
    const link = await bloomPopup({
        title: "Share a Link",
        message: "Paste the website link you want to share in your conversation.",
        icon: "🔗",
        input: true,
        placeholder: "https://example.com",
        confirmText: "Add Link",
        cancelText: "Cancel",
        showCancel: true
    });

    if (!link) return;

    const input = document.getElementById("chatInput");

    if (!input) return;

    input.value += (input.value ? " " : "") + link;
    input.focus();

    bloomNotify("Link added to your message.", "Success", "🔗");
};


/* ==================================
   SEND MESSAGE AND FILE TO AI
================================== */

window.sendMessage = async function() {
    if (isSending || isConvertingUrdu || isListening) return;

    const input = document.getElementById("chatInput");
    const button = document.getElementById("sendButton");

    const message = input.value.trim();

    if (!message && !selectedFile) return;

    if (!currentUser) {
        bloomAlert("Please enter your nickname first.");
        return;
    }

    if (!activeChatId || !getActiveChat()) {
        startNewChat();
    }

    const chatId = activeChatId;
    const file = selectedFile;

    const isImage = file && [
        "jpg", "jpeg", "png", "webp"
    ].includes(file.name.split(".").pop().toLowerCase());

    const finalMessage = message ||
        (isImage
            ? "Please analyze this image and describe what you see."
            : "Please read and summarize the uploaded document.");

    const visibleMessage = file
        ? (isImage ? "🖼️ " : "📎 ") + file.name + "\n" + finalMessage
        : finalMessage;

    addMessageToChat(chatId, visibleMessage, "user");

    input.value = "";
    isSending = true;

    if (button) {
        button.disabled = true;
        button.textContent = "Thinking...";
    }

    showTypingIndicator(chatId);

    try {
        const currentChat = getChatById(chatId);
        const formData = new FormData();

        formData.append("message", finalMessage);
        formData.append("nickname", currentUser);
        formData.append("history", JSON.stringify(currentChat.messages));
        formData.append(
            "documentContext",
            currentChat.documentContext || ""
        );

        if (file) {
            formData.append("file", file);
        }

        const response = await fetch(API_URL + "/api/chat", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.details || data.error ||
                "Server error: " + response.status
            );
        }

        if (data.documentContext) {
            const updatedChat = getChatById(chatId);

            if (updatedChat) {
                updatedChat.documentContext = data.documentContext;
                saveChats();
            }
        }

        if (!data.reply) {
            throw new Error("No AI reply received.");
        }

        hideTypingIndicator();
        addMessageToChat(chatId, data.reply, "bot");

        if (file && selectedFile === file) {
            clearSelectedFile();
        }

    } catch (error) {
        console.error("BloomPath AI Error:", error);

        hideTypingIndicator();

        showChatError(
            chatId,
            "I couldn't process your request. " + error.message
        );

    } finally {
        hideTypingIndicator();

        isSending = false;

        if (button) {
            button.disabled = false;
            button.textContent = "Send →";
        }

        input.focus();
    }
};


/* ==================================
   EMOJI PANEL
================================== */

window.toggleEmojiPanel = function() {
    const panel = document.getElementById("emojiPanel");
    if (panel) panel.classList.toggle("show");
};

window.insertEmoji = function(emoji) {
    const input = document.getElementById("chatInput");
    if (!input) return;

    input.value += emoji;
    input.focus();
};


/* ADD EXTRA EMOJIS WITHOUT REMOVING OLD ONES */

function addExtraEmojis() {
    const panel = document.getElementById("emojiPanel");
    if (!panel || panel.dataset.extraAdded === "true") return;

    panel.dataset.extraAdded = "true";

    const extraEmojis = [
        "😃", "😄", "😁", "😆", "🤣", "🥹", "😇", "🙂",
        "🙃", "😉", "🤗", "🤩", "😘", "😋", "😜", "🤪",
        "😴", "🥱", "🤯", "😱", "🥳", "🤭", "🫶", "💖",
        "💕", "💗", "💞", "💓", "💘", "💝", "💟", "🤍",
        "🖤", "💛", "💚", "🩵", "💙", "🩷", "🧡", "💐",
        "🌹", "🌺", "🌻", "🌼", "🪷", "🌱", "🌿", "🍀",
        "🦋", "🐝", "🐞", "🐱", "🐶", "🐼", "🐰", "🦄",
        "⭐", "🌟", "💫", "🌈", "☀️", "🌙", "☁️", "❄️",
        "🔥", "🎀", "🎁", "🎈", "🎊", "🎨", "📚", "✏️",
        "💻", "💡", "🚀", "🏆", "👏", "🙌", "🤝", "💪",
        "✅", "❌", "❤️‍🔥", "💯", "✨", "🧸", "🍓", "🍒"
    ];

    extraEmojis.forEach(emoji => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = emoji;
        button.onclick = () => insertEmoji(emoji);
        panel.appendChild(button);
    });
}


/* ==================================
   VOICE INPUT DESIGN
================================== */

function addVoiceStyles() {
    if (document.getElementById("bloomVoiceStyles")) return;

    const style = document.createElement("style");
    style.id = "bloomVoiceStyles";

    style.textContent = `
        .voice-modal-overlay {
            position:fixed;
            inset:0;
            background:rgba(35,20,45,.48);
            backdrop-filter:blur(6px);
            display:flex;
            align-items:center;
            justify-content:center;
            z-index:99999;
            animation:voiceFadeIn .25s ease;
        }

        .voice-modal {
            width:min(340px,90%);
            padding:25px;
            border-radius:22px;
            background:#fffaff;
            box-shadow:0 12px 40px rgba(90,50,120,.25);
            text-align:center;
            color:#60466f;
        }

        .voice-modal h3 {
            margin:0 0 8px;
            font-size:21px;
        }

        .voice-modal p {
            margin:0 0 20px;
            font-size:13px;
            color:#917c9d;
        }

        .voice-language-option {
            display:flex;
            align-items:center;
            gap:12px;
            padding:13px;
            margin:10px 0;
            border:2px solid #eadcf0;
            border-radius:14px;
            cursor:pointer;
            transition:.2s ease;
            text-align:left;
        }

        .voice-language-option.selected {
            border-color:#36ad69;
            background:#e9f9ee;
            color:#237d49;
        }

        .voice-radio {
            width:19px;
            height:19px;
            border:2px solid #c5afcf;
            border-radius:50%;
            display:flex;
            align-items:center;
            justify-content:center;
            flex-shrink:0;
        }

        .voice-language-option.selected .voice-radio {
            border-color:#2eaa60;
        }

        .voice-language-option.selected .voice-radio::after {
            content:"";
            width:9px;
            height:9px;
            background:#2eaa60;
            border-radius:50%;
        }

        .voice-start-btn {
            width:100%;
            border:none;
            border-radius:13px;
            padding:13px;
            margin-top:16px;
            background:#36ad69;
            color:white;
            font-size:15px;
            font-weight:bold;
            cursor:pointer;
        }

        .voice-cancel-btn {
            width:100%;
            border:none;
            background:transparent;
            color:#907b9b;
            padding:10px;
            cursor:pointer;
        }

        .voice-recording-indicator {
            display:flex;
            align-items:center;
            justify-content:center;
            flex-wrap:wrap;
            gap:12px;
            padding:12px;
            margin:8px 0;
            border-radius:14px;
            background:#f1e8f7;
            color:#80549a;
            font-size:13px;
            animation:voiceFadeIn .2s ease;
        }

        .voice-wave {
            display:flex;
            align-items:center;
            justify-content:center;
            gap:4px;
            height:27px;
        }

        .voice-wave span {
            display:block;
            width:4px;
            height:7px;
            border-radius:5px;
            background:#36ad69;
            animation:voiceWaveMove .65s ease-in-out infinite alternate;
        }

        .voice-wave span:nth-child(2) { animation-delay:.12s; }
        .voice-wave span:nth-child(3) { animation-delay:.24s; }
        .voice-wave span:nth-child(4) { animation-delay:.36s; }
        .voice-wave span:nth-child(5) { animation-delay:.48s; }

        .voice-change-language {
            border:none;
            background:transparent;
            color:#237d49;
            text-decoration:underline;
            cursor:pointer;
            font-size:12px;
        }

        @keyframes voiceWaveMove {
            from { height:5px; }
            to { height:25px; }
        }

        @keyframes voiceFadeIn {
            from { opacity:0; }
            to { opacity:1; }
        }
    `;

    document.head.appendChild(style);
}


/* ==================================
   MICROPHONE BUTTON FIX
================================== */

function getMicButton() {
    return document.querySelector(
        '#micButton, #voiceButton, #recordButton, ' +
        'button[onclick*="toggleVoiceInput"], ' +
        '[title="Voice typing"], ' +
        '[title="Stop voice typing"], ' +
        '[title="Transcribing audio"]'
    );
}

function resetMicButton() {
    const micButton = getMicButton();

    if (!micButton) {
        console.warn("BloomPath microphone button was not found.");
        return;
    }

    micButton.textContent = "🎤";
    micButton.title = "Voice typing";
    micButton.disabled = false;

    micButton.style.display = "";
    micButton.style.visibility = "visible";
    micButton.style.opacity = "1";
    micButton.style.pointerEvents = "auto";
    micButton.style.background = "";
}


/* ==================================
   LANGUAGE SELECTION
================================== */

function showVoiceLanguagePopup() {
    addVoiceStyles();

    const oldModal = document.getElementById("bloomVoiceModal");
    if (oldModal) oldModal.remove();

    const modal = document.createElement("div");
    modal.id = "bloomVoiceModal";
    modal.className = "voice-modal-overlay";

    const currentLanguage = selectedVoiceLanguage || "en-US";

    modal.innerHTML = `
        <div class="voice-modal">
            <h3>🎤 Voice Language</h3>
            <p>Choose your preferred speaking language.</p>

            <div class="voice-language-option ${currentLanguage === "en-US" ? "selected" : ""}"
                 data-language="en-US">
                <span class="voice-radio"></span>
                <span>🇬🇧 English</span>
            </div>

            <div class="voice-language-option ${currentLanguage === "ur-PK" ? "selected" : ""}"
                 data-language="ur-PK">
                <span class="voice-radio"></span>
                <span>🇵🇰 Urdu (Roman Urdu text)</span>
            </div>

            <button type="button" class="voice-start-btn">
                Save & Start Recording 🎙️
            </button>

            <button type="button" class="voice-cancel-btn">
                Cancel
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    const options = modal.querySelectorAll(".voice-language-option");

    options.forEach(option => {
        option.addEventListener("click", function() {
            options.forEach(item =>
                item.classList.remove("selected")
            );

            this.classList.add("selected");
            selectedVoiceLanguage = this.dataset.language;
        });
    });

    modal.querySelector(".voice-start-btn")
        .addEventListener("click", function() {
            localStorage.setItem(
                VOICE_LANGUAGE_KEY,
                selectedVoiceLanguage
            );

            modal.remove();
            startVoiceRecording();
        });

    modal.querySelector(".voice-cancel-btn")
        .addEventListener("click", function() {
            modal.remove();
            resetMicButton();
        });

    modal.addEventListener("click", function(event) {
        if (event.target === modal) {
            modal.remove();
            resetMicButton();
        }
    });
}


/* ==================================
   RECORDING ANIMATION
================================== */

function showVoiceRecording() {
    addVoiceStyles();

    const area = document.querySelector(".chat-input-area");
    if (!area) return;

    hideVoiceRecording();

    const indicator = document.createElement("div");
    indicator.className = "voice-recording-indicator";
    indicator.id = "bloomVoiceRecording";

    const languageName = selectedVoiceLanguage === "ur-PK"
        ? "Urdu"
        : "English";

    indicator.innerHTML = `
        <span>🎙️ ${languageName} recording...</span>

        <div class="voice-wave">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
        </div>

        <button type="button" class="voice-change-language">
            Change language
        </button>
    `;

    const inputRow = area.querySelector(".input-row");

    if (inputRow) {
        area.insertBefore(indicator, inputRow);
    } else {
        area.appendChild(indicator);
    }

    indicator.querySelector(".voice-change-language")
        .addEventListener("click", function() {
            openLanguageAfterStop = true;
            stopVoiceRecording();
        });
}

function hideVoiceRecording() {
    const indicator = document.getElementById("bloomVoiceRecording");
    if (indicator) indicator.remove();
}


/* ==================================
   START AUDIO RECORDING
================================== */

async function startVoiceRecording() {
    if (isListening || isConvertingUrdu) return;

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        !window.MediaRecorder
    ) {
        bloomAlert(
            "Audio recording is not supported in this browser. Please use the latest Google Chrome."
        );
        resetMicButton();
        return;
    }

    try {
        recordingStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });

        let mimeType = "";

        const supportedTypes = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/ogg;codecs=opus"
        ];

        for (const type of supportedTypes) {
            if (MediaRecorder.isTypeSupported(type)) {
                mimeType = type;
                break;
            }
        }

        mediaRecorder = mimeType
            ? new MediaRecorder(recordingStream, { mimeType })
            : new MediaRecorder(recordingStream);

        audioChunks = [];

        mediaRecorder.ondataavailable = function(event) {
            if (event.data && event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = async function() {
            const recorder = mediaRecorder;

            const audioBlob = new Blob(audioChunks, {
                type: recorder?.mimeType || mimeType || "audio/webm"
            });

            if (recordingStream) {
                recordingStream.getTracks().forEach(track => track.stop());
                recordingStream = null;
            }

            mediaRecorder = null;
            isListening = false;

            hideVoiceRecording();
            resetMicButton();

            if (openLanguageAfterStop) {
                openLanguageAfterStop = false;
                showVoiceLanguagePopup();
                return;
            }

            if (audioBlob.size < 1000) {
                bloomAlert("No clear speech was recorded. Please try again.");
                return;
            }

            await transcribeRecordedAudio(audioBlob);
        };

        mediaRecorder.onerror = function(event) {
            console.error("Audio recording error:", event.error);

            isListening = false;

            if (recordingStream) {
                recordingStream.getTracks().forEach(track => track.stop());
                recordingStream = null;
            }

            mediaRecorder = null;

            hideVoiceRecording();
            resetMicButton();

            bloomAlert("Audio recording failed. Please try again.");
        };

        mediaRecorder.start();

        isListening = true;

        const micButton = getMicButton();

        if (micButton) {
            micButton.textContent = "🔴";
            micButton.title = "Stop voice typing";
            micButton.disabled = false;
            micButton.style.display = "";
            micButton.style.visibility = "visible";
            micButton.style.opacity = "1";
            micButton.style.background = "#e8f8ed";
        }

        showVoiceRecording();

        console.log("BloomPath audio recording started.");

    } catch (error) {
        console.error("Microphone access error:", error);

        isListening = false;

        if (recordingStream) {
            recordingStream.getTracks().forEach(track => track.stop());
            recordingStream = null;
        }

        mediaRecorder = null;

        hideVoiceRecording();
        resetMicButton();

        if (
            error.name === "NotAllowedError" ||
            error.name === "PermissionDeniedError"
        ) {
            bloomAlert("Please allow microphone permission in your browser.");
        } else {
            bloomAlert(
                "Unable to access your microphone. Please check your microphone and try again."
            );
        }
    }
}


/* ==================================
   STOP AUDIO RECORDING
================================== */

function stopVoiceRecording() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
    } else {
        isListening = false;
        hideVoiceRecording();
        resetMicButton();
    }
}


/* ==================================
   SEND AUDIO TO GEMINI
================================== */

async function transcribeRecordedAudio(audioBlob) {
    const input = document.getElementById("chatInput");

    if (!input) {
        resetMicButton();
        return;
    }

    isConvertingUrdu = true;

    const micButton = getMicButton();

    if (micButton) {
        micButton.textContent = "⏳";
        micButton.title = "Transcribing audio";
        micButton.disabled = true;
        micButton.style.display = "";
        micButton.style.visibility = "visible";
    }

    const oldPlaceholder = input.placeholder;
    input.placeholder = "Converting your speech to text...";

    try {
        const formData = new FormData();

        const extension = audioBlob.type.includes("ogg")
            ? "ogg"
            : "webm";

        formData.append(
            "audio",
            audioBlob,
            "bloompath-voice." + extension
        );

        formData.append(
            "language",
            selectedVoiceLanguage || "en-US"
        );

        const response = await fetch(API_URL + "/api/transcribe", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.details || data.error || "Audio transcription failed."
            );
        }

        if (!data.transcript || !data.transcript.trim()) {
            throw new Error("No speech was detected. Please try again.");
        }

        input.value +=
            (input.value.trim() ? " " : "") +
            data.transcript.trim();

        input.focus();

    } catch (error) {
        console.error("Gemini audio transcription error:", error);

        bloomAlert("Voice transcription failed: " + error.message);

    } finally {
        isConvertingUrdu = false;
        input.placeholder = oldPlaceholder;
        resetMicButton();
        input.focus();
    }
}


/* ==================================
   MICROPHONE BUTTON
================================== */

window.toggleVoiceInput = function() {
    if (isConvertingUrdu) return;

    if (isListening && mediaRecorder) {
        stopVoiceRecording();
        return;
    }

    if (!selectedVoiceLanguage) {
        showVoiceLanguagePopup();
        return;
    }

    startVoiceRecording();
};


/* ==================================
   CHANGE SAVED VOICE LANGUAGE
================================== */

window.changeVoiceLanguage = function() {
    if (isListening) {
        openLanguageAfterStop = true;
        stopVoiceRecording();
        return;
    }

    showVoiceLanguagePopup();
};


/* ==================================
   RESTORE SESSION
================================== */

document.addEventListener("DOMContentLoaded", function() {
    const chatInput = document.getElementById("chatInput");
    const nicknameInput = document.getElementById("nicknameInput");

    if (chatInput) {
        chatInput.addEventListener("keydown", function(event) {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
            }
        });
    }

    if (nicknameInput) {
        nicknameInput.addEventListener("keydown", function(event) {
            if (event.key === "Enter") {
                startChat();
            }
        });
    }

    [
        "imageInput",
        "documentInput",
        "generalFileInput"
    ].forEach(id => {
        const fileInput = document.getElementById(id);

        if (fileInput) {
            fileInput.setAttribute(
                "accept",
                ".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            );
        }
    });

    addBloomPopupStyles();
    addExtraEmojis();
    loadChats();

    const savedUser = localStorage.getItem(USER_KEY);

    if (savedUser && nicknameInput) {
        currentUser = savedUser;
        nicknameInput.value = savedUser;

        const greeting = document.getElementById("userGreeting");

        if (greeting) {
            greeting.textContent =
                "Welcome, " + savedUser + "! ♡";
        }
    }

    resetMicButton();
});
